"""
Voice Agent Router â€” /api/v1/agent
Handles chat messages, streaming via SSE, intent scoring, builder queries.
"""

import json
import time
from typing import Optional

from fastapi import APIRouter, HTTPException, Request, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from services.eval_pipeline import eval_pipeline
from security.auth import rate_limit_dependency

# GROQ USAGE POLICY â€” READ BEFORE ADDING CALLS
# 
# Groq is ONLY called in these situations:
# 1. POST /api/agent/end-session â†’ eval_pipeline.save_conversation()
#    Runs AFTER conversation ends. Not in real-time path.
# 2. GET /api/agent/eval/improvements â†’ aggregate improvement suggestions
#    Background task. Not in real-time path.
#
# Groq is NEVER called:
# - During live voice conversation (Gemini handles this)
# - In /api/agent/chat or /api/agent/chat/stream (those endpoints
#   are now deprecated â€” keep them for fallback text chat only)
# - In any WebSocket handler
# - On every message (too expensive, too slow)
#
# Gemini Live = real-time voice (audio in/audio out, tools, VAD)
# Groq = post-session analysis only

router = APIRouter()

# â”€â”€ Session store (in-memory, per process) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# In production, replace with Redis for multi-instance support.
_sessions: dict = {}


# â”€â”€ Request / Response Models â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = "default"
    language: Optional[str] = "auto"
    context: Optional[dict] = {}


class ChatResponse(BaseModel):
    reply: str
    language_detected: str
    intent_score: int
    intent_label: str
    properties: list = []
    builder_alert: Optional[dict] = None
    tour_available: bool = False
    session_id: str
    response_ms: int


class BuilderQueryRequest(BaseModel):
    builder_name: str


class IntentRequest(BaseModel):
    messages: list[dict]  # [{role: "user"|"elena", text: "..."}]
    session: Optional[dict] = {}


class EndSessionRequest(BaseModel):
    conversation_id: str
    messages:        list[dict]
    outcome:         str
    summary:         str
    ratings:         dict = {}
    intent_score:    int  = 0
    metrics:         dict = {}


class TrackTurnRequest(BaseModel):
    turn_id: str
    user_text: str
    session_id: str

class SelectPropertyRequest(BaseModel):
    session_id: str
    property_id: str


# â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def _get_or_create_agent(session_id: str, request: Request):
    """
    Get existing ElenaAgent for this session or create a new one.
    Each session gets its own stateful agent instance.
    """
    if session_id not in _sessions:
        try:
            from services.voice_agent import ElenaAgent
            kb = getattr(request.app.state, "kb", None)
            _sessions[session_id] = ElenaAgent(kb)
        except Exception as e:
            print(f"[Agent Router] Could not create ElenaAgent: {e}")
            return None
    return _sessions.get(session_id)


def _fallback_response(message: str) -> dict:
    """Rule-based fallback when ElenaAgent is unavailable."""
    lower = message.lower()
    reply = "Main samajh gayi. Aapki requirement ke hisaab se options dhundh rahi hoon."

    if "delhi" in lower or "noida" in lower or "gurgaon" in lower:
        reply = "Delhi NCR mein premium options available hain. DLF Arbour aur Prestige Sunrise Park recommend karoongi."
    elif "mumbai" in lower:
        reply = "Mumbai mein Lodha Altamount aur Piramal Aranya â€” dono iconic properties hain."
    elif "bangalore" in lower or "bengaluru" in lower:
        reply = "Bangalore mein Prestige Whitefield Manor aur Sobha Neopolis top picks hain."
    elif "rera" in lower:
        reply = "Hamare platform par sirf RERA-verified properties hain. Kisi bhi property ka RERA number verify karen."
    elif "nri" in lower:
        reply = "NRI buyers ke liye FEMA compliance aur repatriation rules important hain."

    return {
        "reply": reply,
        "language_detected": "hinglish",
        "intent_score": 30,
        "intent_label": "warm",
        "properties": [],
        "builder_alert": None,
        "tour_available": False,
        "session_id": "fallback",
    }


# â”€â”€ Endpoints â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

@router.post("/chat", response_model=ChatResponse)
async def chat(body: ChatRequest, request: Request):
    """
    Main Elena conversational endpoint.
    Processes user message â†’ detects language â†’ scores intent â†’
    queries properties if relevant â†’ returns AI reply + structured data.

    For streaming, use /chat/stream instead.
    """
    start = time.perf_counter()
    session_id = body.session_id or "anon"

    agent = _get_or_create_agent(session_id, request)

    if agent:
        try:
            full_reply = ""
            async for token in agent.process_message(body.message):
                full_reply += token

            summary = agent.get_session_summary()
            ms = round((time.perf_counter() - start) * 1000)
            return {
                "reply": full_reply.strip(),
                "language_detected": summary["detected_language"],
                "intent_score": summary["intent_score"],
                "intent_label": summary["intent_label"],
                "properties": summary.get("properties_shown", []),
                "builder_alert": None,
                "tour_available": False,
                "session_id": session_id,
                "response_ms": ms,
            }
        except Exception as e:
            print(f"[Agent Router] ElenaAgent error: {e}")

    result = _fallback_response(body.message)
    ms = round((time.perf_counter() - start) * 1000)
    return {**result, "response_ms": ms, "session_id": session_id}


@router.post("/chat/stream")
async def chat_stream(body: ChatRequest, request: Request):
    """
    Streaming Elena response via Server-Sent Events (SSE).

    Protocol:
      data: {"type": "filler", "content": "Haan, dekh rahi hoon..."}
      data: {"type": "token",  "content": "Noida"}
      data: {"type": "token",  "content": " Sector 150"}
      ...
      data: {"type": "done",   "summary": {...}}
    """
    session_id = body.session_id or "anon"
    agent = _get_or_create_agent(session_id, request)
    optimizer = getattr(request.app.state, "optimizer", None)

    async def event_stream():
        # â”€â”€ 1. Send instant filler IMMEDIATELY â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        if optimizer:
            intent_type = optimizer.detect_intent(body.message)
            lang = agent.detected_language if agent else "hinglish"
            filler = optimizer.get_instant_filler(intent_type, lang)
            yield f"data: {json.dumps({'type': 'filler', 'content': filler})}\n\n"

        # â”€â”€ 2. Stream full ElenaAgent response token by token â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        if agent:
            try:
                async for token in agent.process_message(body.message):
                    yield f"data: {json.dumps({'type': 'token', 'content': token})}\n\n"

                summary = agent.get_session_summary()
                yield f"data: {json.dumps({'type': 'done', 'summary': summary})}\n\n"

            except Exception as e:
                error_msg = f"Koi technical issue aayi â€” ek second mein dobara try karein."
                yield f"data: {json.dumps({'type': 'error', 'content': error_msg})}\n\n"
        else:
            # Fallback if no agent
            fallback = _fallback_response(body.message)
            yield f"data: {json.dumps({'type': 'token', 'content': fallback['reply']})}\n\n"
            yield f"data: {json.dumps({'type': 'done', 'summary': {}})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.delete("/chat/session/{session_id}")
async def reset_session(session_id: str):
    """Reset a conversation session (start fresh)."""
    if session_id in _sessions:
        _sessions[session_id].reset_session()
        return {"status": "reset", "session_id": session_id}
    return {"status": "not_found", "session_id": session_id}


@router.get("/chat/session/{session_id}/summary")
async def get_session_summary(session_id: str):
    """Get lead intelligence summary for a session."""
    agent = _sessions.get(session_id)
    if not agent:
        raise HTTPException(status_code=404, detail=f"Session '{session_id}' not found")
    return agent.get_session_summary()


@router.post("/intent")
async def score_intent(body: IntentRequest):
    """
    Score intent signals from a conversation thread.
    Returns 0â€“100 score with label (cold/warm/hot) and triggered signals.
    """
    from services.intent_engine import score_messages
    score = score_messages(body.messages, body.session or {})
    return score


@router.get("/builder/{name}")
async def get_builder_intelligence(name: str):
    """
    Return builder intelligence: rating, RERA complaints, verdict, positives/concerns.
    """
    from services.builder_intel import get_builder
    builder = get_builder(name.lower())
    if not builder:
        raise HTTPException(
            status_code=404, detail=f"Builder '{name}' not found in database"
        )
    return builder


@router.post("/tour/narrate")
async def narrate_room(body: dict):
    """
    Generate narration text for a virtual tour room.
    Accepts: {room_name, area_sqft, property_title, language}
    Returns: {narration_text, audio_url, duration_ms}
    """
    room = body.get("room_name", "Living Room")
    language = body.get("language", "hinglish")
    area = body.get("area_sqft", "")

    if language in ("hi", "hindi", "hinglish"):
        narration = (
            f"Aur yeh hai aapka {room}. "
            + (f"{area} sqft ka sundar kamra. " if area else "")
            + "Elena ka suggestion â€” yeh room ghar ka dil hota hai. "
            "Yahan khadte ho toh feel karo ki yeh sach mein ghar lagta hai ya nahi."
        )
    else:
        narration = (
            f"This is your {room}. "
            + (f"A spacious {area} sq ft space. " if area else "")
            + "My personal tip â€” stand here and ask yourself: does this feel like home?"
        )

    return {
        "narration_text": narration,
        "audio_url": None,   # Populated when ElevenLabs API key is set
        "duration_ms": len(narration) * 55,
        "language": language,
    }


@router.post("/end-session")
async def end_session(body: EndSessionRequest):
    """
    Called when user ends conversation (bye/thanks/done).
    Saves conversation, runs Groq eval pipeline async.
    """
    result = await eval_pipeline.save_conversation(
        conversation_id = body.conversation_id,
        messages        = body.messages,
        outcome         = body.outcome,
        summary         = body.summary,
        ratings         = body.ratings,
        intent_score    = body.intent_score,
        metrics         = body.metrics,
    )
    return {
        "saved": True,
        "eval_score":   result.get("eval_score"),
        "improvements": result.get("improvements", []),
    }

@router.get("/eval/dashboard")
async def eval_dashboard():
    """Eval dashboard data â€” conversation quality metrics."""
    return await eval_pipeline.get_dashboard_stats()

@router.get("/eval/improvements")
async def get_improvements():
    """Get top improvement suggestions from eval pipeline."""
    return {"improvements": await eval_pipeline.get_prompt_improvements()}


import re

INTENT_PATTERNS = {
    'BOOK_APPOINTMENT': [
        r'appointment', r'book', r'fix kar', r'schedule', r'visit', r'site visit',
        r'milna hai', r'milwao', r'baat karao'
    ],
    'PROVIDE_BROKER_INFO': [
        r'broker ka number', r'number hai', r'phone hai', r'contact hai',
        r'[6-9]\d{9}'
    ],
    'SHOW_MORE': [
        r'doosra', r'aur dikhao', r'next', r'another', r'ek aur', r'aur koi',
        r'show more', r'different'
    ],
    'CHANGE_LOCATION': [
        r'doosri jagah', r'another locality', r'different area', r'ab \w+ mein',
        r'change karo', r'locality badlo', r'aur koi area'
    ],
    'PROPERTY_INFO': [
        r'facilities', r'amenities', r'pool', r'gym', r'nearby', r'paas kya',
        r'isme kya', r'school', r'hospital', r'mall', r'connectivity',
        r'metro', r'distance', r'kitna door', r'kya kya hai'
    ],
    'SELECT_PROPERTY': [
        r'pehla', r'first', r'doosra', r'second', r'teesra', r'third',
        r'yeh wala', r'ye wala', r'woh wala', r'prestige wala',
        r'is property', r'isko', r'yahan'
    ],
    'CORRECTION': [
        r'nahi nahi', r'galat', r'actually', r'matlab', r'woh nahi',
        r'mera matlab', r'suno', r'arre'
    ],
    'STOP': [
        r'\bstop\b', r'\bruko\b', r'\bwait\b', r'ek minute', r'\bbas\b',
        r'ruk jao', r'sunno', r'hold on'
    ],
    'GENERAL_CONVERSATION': []
}

def detect_intent(user_text: str) -> str:
    text_lower = user_text.lower()
    for intent, patterns in INTENT_PATTERNS.items():
        if intent == 'GENERAL_CONVERSATION':
            continue
        for pattern in patterns:
            if re.search(pattern, text_lower):
                return intent
    return 'GENERAL_CONVERSATION'

def extract_entities(user_text: str, current_state: dict) -> dict:
    """Extract structured entities from user utterance."""
    entities = {}
    text_lower = user_text.lower()

    # Phone number
    phone_match = re.search(r'\b[6-9]\d{9}\b', user_text)
    if phone_match:
        entities['broker_phone'] = phone_match.group()

    # City detection
    cities = {
        'pune': 'Pune', 'mumbai': 'Mumbai', 'noida': 'Noida',
        'gurgaon': 'Gurgaon', 'gurugram': 'Gurgaon', 'bangalore': 'Bangalore',
        'bengaluru': 'Bangalore', 'hyderabad': 'Hyderabad', 'delhi': 'Delhi',
        'chennai': 'Chennai', 'kolkata': 'Kolkata', 'ahmedabad': 'Ahmedabad'
    }
    for key, value in cities.items():
        if key in text_lower:
            entities['city'] = value
            break

    # Correction pattern
    correction_pattern = r'nahi[,\s]+(?:matlab\s+)?(\w+)\s+(?:bola|kaha|tha)'
    correction_match = re.search(correction_pattern, text_lower)
    if correction_match:
        corrected_city = correction_match.group(1).title()
        if corrected_city in cities.values():
            entities['city'] = corrected_city
            entities['is_correction'] = True

    # BHK
    bhk_match = re.search(r'(\d)\s*bhk', text_lower)
    if bhk_match:
        entities['bedrooms'] = int(bhk_match.group(1))

    # Budget
    crore_match = re.search(r'(\d+(?:\.\d+)?)\s*crore', text_lower)
    lakh_match = re.search(r'(\d+(?:\.\d+)?)\s*lakh', text_lower)
    if crore_match:
        entities['budget_max'] = float(crore_match.group(1)) * 10000000
    elif lakh_match:
        entities['budget_max'] = float(lakh_match.group(1)) * 100000

    return entities

@router.post("/track_turn")
async def track_turn(body: TrackTurnRequest, request: Request):
    """
    Called exactly once per finalized user turn by the frontend.
    Updates the backend conversational state synchronously.
    """
    start_time = time.perf_counter()
    
    agent = _get_or_create_agent(body.session_id, request)
    if not agent:
        raise HTTPException(status_code=500, detail="Failed to initialize agent")
        
    # Idempotency protection
    if not hasattr(agent, "processed_turns"):
        agent.processed_turns = set()
        
    if body.turn_id in agent.processed_turns:
        return {
            "status": "ignored",
            "reason": "already_processed",
            "turn_id": body.turn_id,
            "state": agent.get_safe_authoritative_state(body.session_id)
        }
        
    agent.processed_turns.add(body.turn_id)
    
    # State update
    state_start = time.perf_counter()
    lang_result = agent.lang_detector.detect(body.user_text)
    
    agent._extract_preferences_fast(body.user_text)
    agent._update_intent_score(body.user_text, lang_result)
    
    # Detect intent and extract entities
    intent = detect_intent(body.user_text)
    entities = extract_entities(body.user_text, agent.__dict__)

    if 'city' in entities:
        agent.preferences['city'] = entities['city']
    if 'bedrooms' in entities:
        agent.preferences['bhk'] = entities['bedrooms']
    if 'budget_max' in entities:
        agent.preferences['max_budget'] = entities['budget_max']
    if 'broker_phone' in entities:
        agent.broker_phone = entities['broker_phone']
        if getattr(agent, 'pending_action', None) == 'WAITING_FOR_BROKER_PHONE':
            agent.pending_action = None
            intent = 'PROVIDE_BROKER_INFO'
            
    agent.last_intent = intent
    agent.turn_count += 1
    
    state_processing_ms = round((time.perf_counter() - state_start) * 1000, 2)
    total_ms = round((time.perf_counter() - start_time) * 1000, 2)
    
    print(
        f"[ELENA TURN] session_id={body.session_id} "
        f"turn_id={body.turn_id} "
        f"user_text='{body.user_text}' "
        f"language={lang_result.primary} "
        f"intent={intent} "
        f"state_processing_ms={state_processing_ms}ms"
    )
    
    return {
        "status": "success",
        "turn_id": body.turn_id,
        "state": {
            "city": agent.preferences.get("city"),
            "locality_hint": agent.preferences.get("locality_hint", ""),
            "intent": intent,
            "entities": entities,
            "selected_property_id": getattr(agent, "selected_property_id", None),
            "broker_phone_captured": bool(getattr(agent, "broker_phone", None)),
            "appointment_status": getattr(agent, "appointment_status", "NONE"),
            "pending_action": getattr(agent, "pending_action", None),
            "turn_count": agent.turn_count,
            "bhk": agent.preferences.get("bhk"),
            "budget_max": agent.preferences.get("max_budget"),
            "is_correction": entities.get("is_correction", False),
        }
    }

@router.post("/select_property", dependencies=[Depends(rate_limit_dependency)])
async def select_property(body: SelectPropertyRequest, request: Request):
    """
    Validates a property_id and returns the compact authoritative context.
    Updates the agent's selected_property_id state.
    """
    try:
        agent = _get_or_create_agent(body.session_id, request)
        if not agent:
            raise HTTPException(status_code=500, detail="Failed to initialize agent")

        kb = getattr(request.app.state, "kb", None)
        if not kb:
            raise HTTPException(status_code=500, detail="KnowledgeBase not available")

        prop = kb.get_property(body.property_id)
        if not prop:
            raise HTTPException(status_code=404, detail="Property not found or invalid ID")

        # Only return verified fields to avoid hallucination
        compact_context = {
            "property_id": prop.get("id"),
            "title": prop.get("title"),
            "location": prop.get("location"),
            "city": prop.get("city"),
            "price": prop.get("price"),
            "priceLabel": prop.get("priceLabel"),
            "bhk": prop.get("bhk"),
            "area": prop.get("area"),
            "status": prop.get("status"),
            "builder": prop.get("builder"),
            "rera": prop.get("rera"),
            "verified": prop.get("verified", False),
        }

        # Store in authoritative backend state
        agent.selected_property_id = body.property_id

        return {
            "success": True,
            "context": compact_context
        }
    except HTTPException as e:
        # Preserve deliberate HTTP exceptions
        raise e
    except Exception as e:
        print(f"[Agent Router] Error selecting property: {e}")
        return {
            "success": False,
            "error": "Could not retrieve property details at this time."
        }

@router.get("/state/{session_id}")
async def get_agent_state(session_id: str, request: Request):
    """Get the safe authoritative state for a session to recover context."""
    agent = _get_or_create_agent(session_id, request)
    if not agent:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"state": agent.get_safe_authoritative_state(session_id)}
