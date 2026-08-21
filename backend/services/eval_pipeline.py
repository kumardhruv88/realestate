"""
Eval Pipeline — runs AFTER conversations end, not during.
Uses Groq to analyze conversation quality and generate improvements.
This is the ONLY place Groq is called. Never during live voice.
"""

import json
import os
from pathlib import Path
from datetime import datetime
from typing import Optional

try:
    from groq import AsyncGroq
    GROQ_AVAILABLE = True
except ImportError:
    GROQ_AVAILABLE = False

CONVERSATIONS_FILE = Path("./data/conversations.json")
EVAL_RESULTS_FILE  = Path("./data/eval_results.json")
IMPROVEMENTS_FILE  = Path("./data/prompt_improvements.json")

class EvalPipeline:
    
    def __init__(self):
        self.groq = AsyncGroq() if GROQ_AVAILABLE else None
        CONVERSATIONS_FILE.parent.mkdir(parents=True, exist_ok=True)
    
    async def save_conversation(
        self,
        conversation_id: str,
        messages: list[dict],
        outcome: str,
        summary: str,
        ratings: dict,
        intent_score: int = 0,
        metrics: dict = None,
    ) -> dict:
        """Save conversation and trigger async eval."""
        
        conv = {
            "id":           conversation_id,
            "timestamp":    datetime.now().isoformat(),
            "messages":     messages,
            "outcome":      outcome,
            "summary":      summary,
            "ratings":      ratings,
            "intent_score": intent_score,
            "metrics":      metrics or {},
            "eval_score":   None,
            "improvements": [],
        }
        
        # Save to file
        convs = self._load_conversations()
        convs.insert(0, conv)
        self._save_conversations(convs[:200])  # Keep last 200
        
        # Run eval if Groq available
        if self.groq and len(messages) >= 3:
            try:
                eval_result = await self._eval_conversation(conv)
                conv["eval_score"]   = eval_result["score"]
                conv["improvements"] = eval_result["improvements"]
                
                # Update stored record
                convs[0] = conv
                self._save_conversations(convs)
                
                # Save improvements for prompt tuning
                await self._save_improvements(eval_result["improvements"])
                
            except Exception as e:
                print(f"[Eval] Error (non-fatal): {e}")
        
        return conv
    
    async def _eval_conversation(self, conv: dict) -> dict:
        """Use Groq to score conversation quality."""
        
        msg_text = "\n".join([
            f"{m['role'].upper()}: {m['content']}"
            for m in conv["messages"][-20:]  # Last 20 turns
        ])
        
        ratings_summary = f"Thumbs up: {sum(1 for r in conv['ratings'].values() if r == 'up')}, Down: {sum(1 for r in conv['ratings'].values() if r == 'down')}"
        
        prompt = f"""You are evaluating a real estate voice agent conversation.
        
CONVERSATION:
{msg_text}

OUTCOME: {conv['outcome']}
INTENT SCORE: {conv['intent_score']}/100
USER RATINGS: {ratings_summary}

Evaluate on these criteria (1-10 each):
1. Language matching (did agent match user's Hindi/English/Hinglish?)
2. Response length (were responses short enough for voice?)
3. Property accuracy (did agent only mention real properties?)
4. Conversation flow (natural back-and-forth?)
5. Goal achievement (did conversation lead toward its outcome?)

Return JSON only:
{{
  "score": <average 1-10>,
  "breakdown": {{
    "language_matching": <1-10>,
    "response_length": <1-10>,
    "property_accuracy": <1-10>,
    "conversation_flow": <1-10>,
    "goal_achievement": <1-10>
  }},
  "improvements": [
    "<specific thing agent said that was wrong or too long>",
    "<another issue>"
  ],
  "good_examples": [
    "<something agent said that was excellent>"
  ]
}}"""

        response = await self.groq.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
            temperature=0.3,
        )
        
        text = response.choices[0].message.content
        # Strip markdown if present
        text = text.strip().strip("```json").strip("```").strip()
        return json.loads(text)
    
    async def get_prompt_improvements(self) -> list[str]:
        """
        Aggregates improvements from recent conversations.
        Used to tune the system prompt over time.
        """
        evals = self._load_eval_results()
        if not evals:
            return []
        
        # Collect all improvements from last 20 evals
        all_improvements = []
        for e in evals[:20]:
            all_improvements.extend(e.get("improvements", []))
        
        if not all_improvements or not self.groq:
            return all_improvements[:5]
        
        # Use Groq to cluster and prioritize
        prompt = f"""These are issues found in recent AI voice agent conversations:

{chr(10).join(f'- {i}' for i in all_improvements[:30])}

Group these into the top 5 most important patterns to fix.
Return a JSON array of 5 specific, actionable improvements.
JSON only, no explanation."""

        response = await self.groq.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.3,
        )
        text = response.choices[0].message.content.strip().strip("```json").strip("```")
        return json.loads(text)
    
    async def get_dashboard_stats(self) -> dict:
        convs = self._load_conversations()
        evals = self._load_eval_results()
        
        rated    = [c for c in convs if c.get("eval_score") is not None]
        avg_score = round(sum(c["eval_score"] for c in rated) / len(rated), 1) if rated else 0
        
        return {
            "total_conversations": len(convs),
            "avg_quality_score":   avg_score,
            "outcomes": {
                "appointment_booked": sum(1 for c in convs if c.get("outcome") == "appointment_booked"),
                "interested":         sum(1 for c in convs if c.get("outcome") == "interested"),
                "not_interested":     sum(1 for c in convs if c.get("outcome") == "not_interested"),
            },
            "avg_intent_score": round(
                sum(c.get("intent_score", 0) for c in convs) / len(convs), 0
            ) if convs else 0,
            "recent_conversations": [
                {
                    "id":        c["id"],
                    "timestamp": c["timestamp"],
                    "outcome":   c["outcome"],
                    "score":     c.get("eval_score"),
                    "turns":     len(c["messages"]),
                }
                for c in convs[:10]
            ],
            "top_improvements": await self.get_prompt_improvements(),
        }
    
    def _load_conversations(self) -> list:
        try:
            return json.loads(CONVERSATIONS_FILE.read_text()) if CONVERSATIONS_FILE.exists() else []
        except: return []
    
    def _save_conversations(self, convs: list) -> None:
        CONVERSATIONS_FILE.write_text(json.dumps(convs, indent=2))
    
    def _load_eval_results(self) -> list:
        try:
            return json.loads(EVAL_RESULTS_FILE.read_text()) if EVAL_RESULTS_FILE.exists() else []
        except: return []
    
    async def _save_improvements(self, improvements: list) -> None:
        existing = []
        if IMPROVEMENTS_FILE.exists():
            try: existing = json.loads(IMPROVEMENTS_FILE.read_text())
            except: pass
        existing.extend([{"text": i, "timestamp": datetime.now().isoformat()} for i in improvements])
        IMPROVEMENTS_FILE.write_text(json.dumps(existing[-100:], indent=2))


eval_pipeline = EvalPipeline()
