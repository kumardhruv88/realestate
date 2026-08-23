"""
ElenaAgent â€” Full Intelligence Voice Agent
Pipeline: lang detect â†’ pref extract â†’ parallel search â†’ build context â†’ stream Groq
Target: < 400ms to first token.
"""

import asyncio
import json
import re
import time
from typing import AsyncGenerator, Dict, List, Optional

try:
    from groq import AsyncGroq
    GROQ_AVAILABLE = True
except ImportError:
    GROQ_AVAILABLE = False

from .knowledge_base import KnowledgeBaseService
from .language_detector import FastLanguageDetector, LanguageResult
from .elena_system_prompt import build_system_prompt


class ElenaAgent:
    """
    Stateful per-session voice agent.
    One instance per WebSocket connection â€” do NOT share across sessions.
    """

    def __init__(self, kb: KnowledgeBaseService):
        self.kb = kb
        self.lang_detector = FastLanguageDetector()

        # Lazy-load system prompt (cached after first call)
        self._system_prompt: Optional[str] = None

        # Groq client
        self.groq = AsyncGroq() if GROQ_AVAILABLE else None

        # â”€â”€ Session state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        self.conversation_history: List[Dict] = []
        self.preferences: Dict = {}
        self.intent_score: int = 0
        self.detected_language: str = "hinglish"
        self.user_emotion: str = "neutral"
        self.turn_count: int = 0
        self.last_properties: List[Dict] = []
        self.selected_property_id: Optional[str] = None
        self.shown_property_ids: List[str] = []
        self.rejected_property_ids: List[str] = []

    @property
    def system_prompt(self) -> str:
        if self._system_prompt is None:
            self._system_prompt = build_system_prompt()
        return self._system_prompt

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # MAIN PIPELINE
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    async def process_message(
        self,
        user_message: str
    ) -> AsyncGenerator[str, None]:
        """
        Full pipeline:
        1. Language detect  (< 5ms,  synchronous)
        2. Pref extract     (< 10ms, synchronous)
        3. Parallel search  (async, properties + market context)
        4. Build prompt     (< 5ms)
        5. Stream Groq      (first token target < 300ms)

        Total to first token target: < 400ms
        """

        start_time = time.time()

        # â”€â”€ STEP 1: Language + emotion detection â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        lang_result = self.lang_detector.detect(user_message)
        self.detected_language = lang_result.primary
        self.user_emotion = lang_result.emotion

        # â”€â”€ STEP 2: Extract preferences & update intent score â”€â”€â”€â”€â”€â”€â”€â”€
        self._extract_preferences_fast(user_message)
        self._update_intent_score(user_message, lang_result)

        # â”€â”€ STEP 3: Parallel knowledge retrieval â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        context_properties: List[Dict] = []
        market_context: str = ""

        search_tasks = []

        # Only semantic-search if there's enough signal
        if (
            self.preferences.get("city")
            or self.preferences.get("bhk")
            or len(user_message) > 15
        ):
            search_tasks.append(
                self._safe_semantic_search(user_message)
            )

        if self.preferences.get("city"):
            search_tasks.append(
                self._safe_market_context(self.preferences["city"])
            )

        if search_tasks:
            results = await asyncio.gather(*search_tasks, return_exceptions=True)
            for r in results:
                if isinstance(r, list):
                    context_properties = r
                    self.last_properties = r
                elif isinstance(r, str):
                    market_context = r

        # â”€â”€ STEP 4: Build rich context string â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        context = self._build_context(
            user_message, context_properties, market_context, lang_result
        )

        self.conversation_history.append({"role": "user", "content": context})

        elapsed_ms = (time.time() - start_time) * 1000
        print(
            f"[Elena] Pre-process: {elapsed_ms:.0f}ms | "
            f"Lang: {lang_result.primary} | "
            f"Emotion: {lang_result.emotion} | "
            f"Score: {self.intent_score} | "
            f"Props: {len(context_properties)}"
        )

        # â”€â”€ STEP 5: Stream from Groq â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        if not self.groq:
            # Fallback: rule-based response (no Groq key)
            fallback = self._rule_based_fallback(user_message, lang_result)
            self.conversation_history.append(
                {"role": "assistant", "content": fallback}
            )
            self.turn_count += 1
            for word in fallback.split():
                yield word + " "
            return

        full_response = ""
        first_token_logged = False

        try:
            stream = await self.groq.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    *self._get_recent_history(),
                ],
                max_tokens=250,
                temperature=0.72,
                top_p=0.9,
                stream=True,
                presence_penalty=0.1,
                frequency_penalty=0.1,
            )

            async for chunk in stream:
                delta = chunk.choices[0].delta.content
                if delta:
                    if not first_token_logged:
                        ttft = (time.time() - start_time) * 1000
                        print(f"[Elena] First token: {ttft:.0f}ms")
                        first_token_logged = True
                    full_response += delta
                    yield delta

        except Exception as e:
            print(f"[Elena] Groq error: {e}")
            fallback = self._rule_based_fallback(user_message, lang_result)
            full_response = fallback
            yield fallback

        self.conversation_history.append(
            {"role": "assistant", "content": full_response}
        )
        self.turn_count += 1

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # CONTEXT BUILDER
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    def _build_context(
        self,
        user_message: str,
        properties: List[Dict],
        market_context: str,
        lang_result: LanguageResult,
    ) -> str:
        parts = [user_message]

        # Language instruction â€” critical for correct language output
        lang_map = {
            "hindi": "Respond in warm Hinglish (60% Hindi, 40% English technical terms). Devanagari ok.",
            "hinglish": "Respond in natural Hinglish â€” how educated Delhi/Mumbai millennials speak.",
            "english": "Respond in friendly professional English. Occasional Hindi warmth ('bilkul', 'haan') is ok.",
            "punjabi": "Respond in English/Hinglish with Punjabi warmth. Use 'ji' frequently.",
            "tamil": "Respond in clear, respectful English. Be formal and thorough.",
            "telugu": "Respond in clear, respectful English. Be formal and thorough.",
        }
        parts.append(
            f"\n[LANGUAGE]: {lang_map.get(lang_result.primary, 'Natural Hinglish')}"
        )

        # Emotion instruction
        if lang_result.emotion != "neutral":
            emotion_map = {
                "worried": "User seems worried. Be extra reassuring, slow down, simplify.",
                "excited": "User seems excited. Match their energy, channel it toward booking a visit.",
                "frustrated": "User seems frustrated. Validate first: 'Main samajhti hoon.' Then help fast.",
                "rushed": "User is in a hurry. Skip pleasantries, go straight to solutions.",
            }
            parts.append(
                f"\n[EMOTION]: {emotion_map.get(lang_result.emotion, '')}"
            )

        # Properties context
        if properties:
            prop_ctx = "\n[MATCHING PROPERTIES FOUND â€” reference these specifically]:\n"
            for i, p in enumerate(properties[:3], 1):
                nearby = p.get("nearby", {})
                metro = nearby.get("metro", {}) if isinstance(nearby, dict) else {}
                broker = p.get("broker", {}) if isinstance(p.get("broker"), dict) else {}

                prop_ctx += (
                    f"\n{i}. {p.get('title', '')}\n"
                    f"   Builder: {p.get('builder', '')} | "
                    f"Price: â‚¹{p.get('price', 0):,} | "
                    f"â‚¹{p.get('pricePerSqft', p.get('price_psf', 0)):,}/sqft\n"
                    f"   Area: {p.get('area', '')} sqft | "
                    f"{p.get('bhk', '')} BHK | {p.get('status', '')}\n"
                    f"   Floor: {p.get('floor', 'N/A')} | "
                    f"Facing: {p.get('facing', 'N/A')}\n"
                    f"   Location: {p.get('location', '')}\n"
                )
                if metro.get("name"):
                    prop_ctx += (
                        f"   Metro: {metro['name']} "
                        f"({metro.get('distance_m', '')}m)\n"
                    )
                if broker.get("name"):
                    prop_ctx += (
                        f"   Broker: {broker['name']} | {broker.get('phone', '')}\n"
                    )
            parts.append(prop_ctx)
            parts.append(
                "[INSTRUCTION]: Reference these properties specifically. "
                "Use real prices, real locations. Sound like you personally know them."
            )

        # Market context
        if market_context:
            parts.append(f"\n[MARKET DATA]: {market_context}")

        # Accumulated user preferences
        if self.preferences:
            parts.append(
                f"\n[USER PROFILE ACCUMULATED]: {json.dumps(self.preferences, ensure_ascii=False)}"
            )

        # Conversation stage guidance
        if self.turn_count == 0:
            parts.append(
                "\n[STAGE]: FIRST MESSAGE. Greet warmly in matched language. "
                "Ask exactly ONE qualifying question (budget or location)."
            )
        elif self.turn_count < 3:
            parts.append(
                "\n[STAGE]: EARLY CONVERSATION. Keep qualifying naturally. "
                "Don't recommend yet unless they've given budget AND location."
            )
        elif self.intent_score > 60:
            parts.append(
                "\n[STAGE]: HOT LEAD. Move toward booking a site visit naturally. "
                "Use soft close or urgency close from your techniques."
            )
        else:
            parts.append(
                "\n[STAGE]: MID CONVERSATION. Continue qualifying and building trust."
            )

        return "\n".join(parts)

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # PREFERENCE EXTRACTION (rule-based, < 10ms)
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    def _extract_preferences_fast(self, message: str) -> None:
        msg = message.lower()

        # BHK
        for n in [1, 2, 3, 4, 5]:
            if f"{n}bhk" in msg or f"{n} bhk" in msg or f"{n} bedroom" in msg:
                self.preferences["bhk"] = n
                break

        # City / locality mapping
        city_map = {
            "noida": "Delhi NCR",
            "gurgaon": "Delhi NCR",
            "gurugram": "Delhi NCR",
            "delhi": "Delhi NCR",
            "faridabad": "Delhi NCR",
            "greater noida": "Delhi NCR",
            "dwarka": "Delhi NCR",
            "mumbai": "Mumbai",
            "thane": "Mumbai",
            "navi mumbai": "Mumbai",
            "powai": "Mumbai",
            "andheri": "Mumbai",
            "pune": "Pune",
            "hinjewadi": "Pune",
            "baner": "Pune",
            "wakad": "Pune",
            "bangalore": "Bangalore",
            "bengaluru": "Bangalore",
            "whitefield": "Bangalore",
            "sarjapur": "Bangalore",
            "hsr layout": "Bangalore",
            "hebbal": "Bangalore",
            "hyderabad": "Hyderabad",
            "gachibowli": "Hyderabad",
            "hitech city": "Hyderabad",
            "kondapur": "Hyderabad",
            "chennai": "Chennai",
            "omr": "Chennai",
        }
        for kw, city in city_map.items():
            if kw in msg:
                prev_city = self.preferences.get("city")
                if prev_city and prev_city != city:
                    # City fundamentally changed â€” reset active property search context
                    self.preferences.pop("locality_hint", None)
                    self.last_properties = []
                    self.selected_property_id = None
                    self.shown_property_ids = []
                    
                self.preferences["city"] = city
                if kw not in {"mumbai", "pune", "bangalore", "hyderabad", "delhi", "chennai"}:
                    self.preferences["locality_hint"] = kw
                break

        # Budget â€” handles lakh, lac, crore, cr, L
        budget_patterns = [
            (r"(\d+(?:\.\d+)?)\s*crore", 1e7),
            (r"(\d+(?:\.\d+)?)\s*(?:cr)\b", 1e7),
            (r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b", 1e5),
        ]
        for pattern, multiplier in budget_patterns:
            m = re.search(pattern, msg)
            if m:
                self.preferences["max_budget"] = int(float(m.group(1)) * multiplier)
                break

        # Furnishing
        if "semi" in msg and "furnished" in msg:
            self.preferences["furnishing"] = "semi-furnished"
        elif "unfurnished" in msg or "bare shell" in msg:
            self.preferences["furnishing"] = "unfurnished"
        elif "furnished" in msg:
            self.preferences["furnishing"] = "fully-furnished"

        # Property status preference
        if any(w in msg for w in ["ready", "immediate", "abhi", "possession now"]):
            self.preferences["status_preference"] = "ready_to_move"
        elif any(w in msg for w in ["under construction", "new launch", "pre launch", "upcoming"]):
            self.preferences["status_preference"] = "under_construction"

        # NRI signals
        if any(w in msg for w in [
            "nri", "abroad", "usa", "uk", "dubai", "canada",
            "dollar", "pound", "dirham", "remote", "overseas"
        ]):
            self.preferences["is_nri"] = True

        # Property type
        if "villa" in msg:
            self.preferences["property_type"] = "villa"
        elif "plot" in msg or "land" in msg:
            self.preferences["property_type"] = "plot"
        elif "penthouse" in msg:
            self.preferences["property_type"] = "penthouse"

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # INTENT SCORING
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    def _update_intent_score(self, message: str, lang_result: LanguageResult) -> None:
        msg = message.lower()

        scoring_map = {
            35: ["book", "appointment", "visit", "milna", "dekhna", "site visit"],
            25: ["urgent", "jaldi", "asap", "immediately", "next month", "shifting"],
            20: ["broker", "contact", "number", "call me", "phone"],
            15: ["loan", "emi", "finance", "interested", "serious"],
            10: ["parking", "possession", "carpet", "floors", "amenities"],
        }

        for points, keywords in scoring_map.items():
            if any(kw in msg for kw in keywords):
                self.intent_score = min(100, self.intent_score + points)

        # Budget specified = serious buyer
        if "max_budget" in self.preferences:
            self.intent_score = min(100, self.intent_score + 15)

        # Emotion modifiers
        if lang_result.emotion == "excited":
            self.intent_score = min(100, self.intent_score + 10)
        elif lang_result.emotion == "rushed":
            self.intent_score = min(100, self.intent_score + 20)

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # SAFE WRAPPERS (handle KB unavailability gracefully)
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    async def _safe_semantic_search(self, query: str) -> List[Dict]:
        try:
            filters = {
                k: v for k, v in {
                    "city": self.preferences.get("city"),
                    "bhk": self.preferences.get("bhk"),
                    "max_price": self.preferences.get("max_budget"),
                }.items() if v
            }
            return await self.kb.semantic_search(
                query=query, filters=filters, n_results=3
            )
        except Exception as e:
            print(f"[Elena] Search error (non-fatal): {e}")
            return []

    async def _safe_market_context(self, city: str) -> str:
        try:
            return await self.kb.get_market_context(city)
        except Exception as e:
            print(f"[Elena] Market context error (non-fatal): {e}")
            return ""

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # RULE-BASED FALLBACK (when Groq is unavailable)
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    def _rule_based_fallback(
        self, message: str, lang_result: LanguageResult
    ) -> str:
        msg = message.lower()
        lang = lang_result.primary

        greetings = {
            "hindi": "Namaste ji! Main Elena hoon. Budget aur location batao â€” main best options dhundhti hoon.",
            "english": "Hello! I'm Elena, your property advisor. Tell me your budget and preferred location!",
            "hinglish": "Hello ji! Elena hoon. Kya dhundh rahe ho â€” budget aur area batao, main help karungi!",
        }

        if any(w in msg for w in ["hello", "hi", "namaste", "hey", "bol"]):
            return greetings.get(lang, greetings["hinglish"])

        if any(w in msg for w in ["price", "rate", "kitna", "cost", "budget"]):
            city = self.preferences.get("city", "your city")
            if lang == "english":
                return f"Property prices in {city} vary by area and size. Can you tell me your budget range so I can give you accurate numbers?"
            return f"{city} mein rates area ke hisaab se alag hote hain â€” aapka budget roughly kitna hai? Taki main exact figures bataa sakoon."

        if any(w in msg for w in ["visit", "dekhna", "appointment", "book"]):
            if lang == "english":
                return "Absolutely! I can arrange a site visit. Which day works for you â€” weekday or weekend?"
            return "Bilkul! Visit arrange kar deti hoon â€” weekday chahiye ya weekend?"

        # Default qualifier
        if lang == "english":
            return "I'd love to help! Could you tell me your budget range and which city or area you're looking in?"
        return "Zaroor help karungi! Budget roughly kitna hai aur kahan dhundh rahe ho â€” city ya area batao?"

    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    # HISTORY MANAGEMENT
    # â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    def _get_recent_history(self) -> List[Dict]:
        """Returns last 12 turns to stay within context window."""
        return self.conversation_history[-12:]

    def get_session_summary(self) -> Dict:
        """Returns session data for Leads dashboard integration."""
        return {
            "preferences": self.preferences,
            "intent_score": self.intent_score,
            "intent_label": (
                "hot" if self.intent_score > 65
                else "warm" if self.intent_score > 30
                else "cold"
            ),
            "detected_language": self.detected_language,
            "user_emotion": self.user_emotion,
            "turn_count": self.turn_count,
            "properties_shown": len(self.last_properties),
        }

    def get_safe_authoritative_state(self, session_id: str) -> Dict:
        """
        Returns a safe public representation of the conversational state.
        Filters out internal scores, full raw history, and secrets.
        """
        return {
            "session_id": session_id,
            "detected_language": self.detected_language,
            "user_emotion": self.user_emotion,
            "city": self.preferences.get("city"),
            "locality": self.preferences.get("locality_hint"),
            "budget_max": self.preferences.get("max_budget"),
            "bhk": self.preferences.get("bhk"),
            "property_type": self.preferences.get("property_type"),
            "status_preference": self.preferences.get("status_preference"),
            "is_nri": self.preferences.get("is_nri"),
            "furnishing": self.preferences.get("furnishing"),
            "turn_count": self.turn_count,
            "shown_properties_count": len(self.last_properties),
            "intent_label": (
                "hot" if self.intent_score > 65
                else "warm" if self.intent_score > 30
                else "cold"
            ),
        }

    def reset_session(self) -> None:
        """Reset all session state for a new conversation."""
        self.conversation_history = []
        self.preferences = {}
        self.intent_score = 0
        self.detected_language = "hinglish"
        self.user_emotion = "neutral"
        self.turn_count = 0
        self.last_properties = []
        self.selected_property_id = None
        self.shown_property_ids = []
        self.rejected_property_ids = []
