from fastapi import APIRouter, Request, HTTPException, Depends
from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
import os
import json
import tempfile
from pathlib import Path
from security.auth import rate_limit_dependency, sanitize_input

router = APIRouter()

# Data Paths
DATA_DIR = Path(__file__).parent.parent / "data"
LEADS_FILE = DATA_DIR / "leads" / "leads.json"
APPOINTMENTS_FILE = DATA_DIR / "appointments" / "appointments.json"

def _load_json(filepath: Path, default=list):
    if not filepath.exists():
        return default()
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default()

def _save_json(filepath: Path, data):
    filepath.parent.mkdir(parents=True, exist_ok=True)
    temp_fd, temp_path = tempfile.mkstemp(dir=filepath.parent)
    with os.fdopen(temp_fd, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
    os.replace(temp_path, filepath)

# In-memory caches backed by files
leads_store: List[dict] = _load_json(LEADS_FILE)
appointments_store: List[dict] = _load_json(APPOINTMENTS_FILE)

class LeadCreate(BaseModel):
    property_id: str
    property_name: str
    user_name: str
    user_phone: str
    user_email: Optional[str] = None
    city: str
    budget: Optional[int] = None
    bhk: Optional[int] = None
    intent_score: int = 0
    session_id: str
    broker_name: Optional[str] = None
    broker_phone: Optional[str] = None
    
    @field_validator("user_name", "user_phone")
    @classmethod
    def sanitize_fields(cls, v):
        return sanitize_input(v)
    
    @field_validator("user_phone")
    @classmethod
    def validate_phone(cls, v):
        import re
        cleaned = re.sub(r'[^0-9+]', '', v)
        if len(cleaned) < 10:
            raise ValueError("Invalid phone number")
        return cleaned

class LeadUpdate(BaseModel):
    status: str  # REQUESTED|PENDING|CONFIRMED|VISITED|CLOSED
    notes: Optional[str] = None
    appointment_date: Optional[str] = None
    appointment_time: Optional[str] = None

class AppointmentBook(BaseModel):
    lead_id: str
    session_id: str
    property_id: Optional[str] = None
    date: str
    time: str
    broker_name: str
    broker_email: Optional[str] = None
    broker_phone: str
    user_name: str
    user_phone: str
    property_name: str

@router.get("/", dependencies=[Depends(rate_limit_dependency)])
async def get_leads(
    status: Optional[str] = None,
    city: Optional[str] = None,
    min_score: Optional[int] = None
):
    filtered = leads_store
    if status:
        filtered = [l for l in filtered if l["status"] == status]
    if city:
        filtered = [l for l in filtered if l["city"] == city]
    if min_score:
        filtered = [
            l for l in filtered 
            if l["intent_score"] >= min_score
        ]
    
    # Sort by intent score desc
    filtered.sort(key=lambda x: x["intent_score"], reverse=True)
    return {"leads": filtered, "total": len(filtered)}

@router.post("/", dependencies=[Depends(rate_limit_dependency)])
async def create_lead(lead: LeadCreate):
    # Check for existing lead by session_id (idempotency)
    existing_lead = next((l for l in leads_store if l.get("session_id") == lead.session_id), None)
    
    if existing_lead:
        existing_lead["property_id"] = lead.property_id
        existing_lead["property_name"] = lead.property_name
        existing_lead["user_name"] = lead.user_name
        existing_lead["user_phone"] = lead.user_phone
        if lead.user_email:
            existing_lead["user_email"] = lead.user_email
        existing_lead["city"] = lead.city
        existing_lead["budget"] = lead.budget
        existing_lead["bhk"] = lead.bhk
        existing_lead["intent_score"] = lead.intent_score
        existing_lead["broker_name"] = lead.broker_name
        existing_lead["broker_phone"] = lead.broker_phone
        existing_lead["updated_at"] = datetime.now().isoformat()
        
        # Add activity about update
        if existing_lead["property_id"] != lead.property_id:
            existing_lead["activities"].append({
                "type": "inquiry_update",
                "message": f"Updated inquiry via Elena for {lead.property_name}",
                "timestamp": datetime.now().isoformat()
            })
            
        _save_json(LEADS_FILE, leads_store)
        return {"lead": existing_lead, "message": "Lead updated"}

    lead_dict = lead.model_dump()
    lead_dict["id"] = f"LEAD{len(leads_store)+1:04d}"
    lead_dict["status"] = "REQUESTED"
    lead_dict["created_at"] = datetime.now().isoformat()
    lead_dict["updated_at"] = datetime.now().isoformat()
    lead_dict["activities"] = [{
        "type": "inquiry",
        "message": f"New inquiry via Elena for {lead.property_name}",
        "timestamp": datetime.now().isoformat()
    }]
    
    leads_store.append(lead_dict)
    _save_json(LEADS_FILE, leads_store)
    return {"lead": lead_dict, "message": "Lead created"}

@router.put("/{lead_id}")
async def update_lead(lead_id: str, update: LeadUpdate):
    lead = next(
        (l for l in leads_store if l["id"] == lead_id), None
    )
    if not lead:
        raise HTTPException(404, "Lead not found")
    
    old_status = lead["status"]
    lead["status"] = update.status
    lead["updated_at"] = datetime.now().isoformat()
    
    if update.notes:
        lead["notes"] = sanitize_input(update.notes)
    
    if update.appointment_date:
        lead["appointment_date"] = update.appointment_date
        lead["appointment_time"] = update.appointment_time
    
    # Add activity
    lead["activities"].append({
        "type": "status_change",
        "message": f"Status: {old_status} → {update.status}",
        "timestamp": datetime.now().isoformat()
    })
    
    _save_json(LEADS_FILE, leads_store)
    return {"lead": lead}

@router.post("/book-appointment", dependencies=[Depends(rate_limit_dependency)])
async def book_appointment(booking: AppointmentBook):
    try:
        # Find and update lead matching BOTH lead_id and session_id (Ownership Check)
        lead = next(
            (l for l in leads_store if l["id"] == booking.lead_id and l["session_id"] == booking.session_id),
            None
        )
        
        # Fallback if lead_id was mistakenly sent as session_id (which frontend currently does)
        if not lead:
            lead = next(
                (l for l in leads_store if l["session_id"] == booking.session_id),
                None
            )
            
        if not lead:
            # Create a new lead if it doesn't exist
            lead = {
                "id": booking.session_id, # Use session_id as id for now
                "session_id": booking.session_id,
                "property_id": booking.property_id or "",
                "property_name": booking.property_name,
                "user_name": booking.user_name,
                "user_phone": booking.user_phone,
                "city": "Unknown",
                "intent_score": 75, # High intent since they booked an appointment
                "status": "REQUESTED",
                "broker_name": booking.broker_name,
                "broker_phone": booking.broker_phone,
                "created_at": datetime.now().isoformat(),
                "updated_at": datetime.now().isoformat(),
                "activities": [{
                    "type": "inquiry",
                    "message": f"New inquiry and appointment via Elena for {booking.property_name}",
                    "timestamp": datetime.now().isoformat()
                }]
            }
            leads_store.append(lead)

        # Model cannot confirm appointments directly
        lead["status"] = "PENDING_CONFIRMATION"
        lead["appointment_date"] = booking.date
        lead["appointment_time"] = booking.time
        lead["updated_at"] = datetime.now().isoformat()
        lead["activities"].append({
            "type": "appointment",
            "message": (
                f"Visit booked with {booking.broker_name} "
                f"on {booking.date} at {booking.time}"
            ),
            "timestamp": datetime.now().isoformat()
        })
        
        # Save leads since lead status updated
        _save_json(LEADS_FILE, leads_store)
        
        # Add to appointments store
        appointment_dict = booking.model_dump()
        appointment_dict["id"] = f"APT{len(appointments_store)+1:04d}"
        appointment_dict["created_at"] = datetime.now().isoformat()
        appointments_store.append(appointment_dict)
        _save_json(APPOINTMENTS_FILE, appointments_store)
    
        # Send email notification (mock for now)
        notification = {
            "to_broker": {
                "email": booking.broker_email,
                "phone": booking.broker_phone,
                "message": (
                    f"New appointment request: {booking.user_name} "
                    f"({booking.user_phone}) wants to visit "
                    f"{booking.property_name} on {booking.date} "
                    f"at {booking.time}"
                )
            },
            "to_user": {
                "phone": booking.user_phone,
                "message": (
                    f"Visit request received! {booking.property_name} "
                    f"on {booking.date} at {booking.time}. "
                    f"Broker: {booking.broker_name} "
                    f"({booking.broker_phone}) will confirm shortly."
                )
            }
        }
        
        return {
            "success": True,
            "appointment": booking.model_dump(),
            "notifications": notification,
            "message": "Appointment requested and notifications sent"
        }
    except Exception as e:
        print(f"[Leads] Error booking appointment: {e}")
        return {
            "success": False,
            "error": "Could not process the appointment request at this time.",
            "message": "Internal error"
        }

class VoiceCallSnapshot(BaseModel):
    """Everything the live voice console knows about one call. Sent every few
    seconds while the call runs and once more, with the summary, at hang-up."""
    session_id: str
    status: str = "in_progress"  # in_progress | completed | failed
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    duration_sec: Optional[int] = None
    outcome: Optional[str] = None
    requirements: dict = {}
    transcript: List[dict] = []
    tool_calls: List[dict] = []
    summary: Optional[dict] = None
    matched_property_name: Optional[str] = None
    fields_captured: int = 0
    telemetry: Optional[dict] = None
    safety: Optional[dict] = None

    @field_validator("session_id")
    @classmethod
    def valid_session(cls, v):
        import re
        if not re.fullmatch(r"[A-Za-z0-9_\-]{6,80}", v):
            raise ValueError("Invalid session id")
        return v


@router.post("/voice-call", dependencies=[Depends(rate_limit_dependency)])
async def upsert_voice_call(call: VoiceCallSnapshot):
    """Create or update the lead for a voice call, keyed by session id."""
    req = call.requirements or {}
    now = datetime.now().isoformat()
    summary = call.summary or {}
    qual = summary.get("qualification") or {}

    lead = next((l for l in leads_store if l.get("session_id") == call.session_id), None)
    if lead is None:
        lead = {
            "id": f"LEAD{len(leads_store) + 1:04d}",
            "session_id": call.session_id,
            "created_at": call.started_at or now,
            "activities": [{"type": "call", "message": "Voice call with Elena started", "timestamp": now}],
        }
        leads_store.append(lead)

    cities = req.get("preferredCities") or []
    locations = req.get("preferredLocations") or []
    property_ids = req.get("interestedPropertyIds") or []
    previous_visit = lead.get("site_visit_preference")

    lead.update({
        "channel": "voice",
        "call_status": call.status,
        "user_name": req.get("name") or lead.get("user_name") or "Unidentified caller",
        "user_phone": req.get("phone") or lead.get("user_phone") or "",
        "user_email": req.get("email") or lead.get("user_email"),
        "city": cities[0] if cities else (locations[0] if locations else lead.get("city", "")),
        "locality": ", ".join(locations) if locations else lead.get("locality", ""),
        "budget": req.get("budgetMaxInr") or req.get("budgetMinInr") or lead.get("budget"),
        "bhk": lead.get("bhk"),
        "property_id": property_ids[0] if property_ids else lead.get("property_id", ""),
        "property_name": call.matched_property_name or lead.get("property_name", ""),
        "requirements": req,
        "transcript": call.transcript[-300:],
        "tool_calls": call.tool_calls[-100:],
        **({"telemetry": call.telemetry} if call.telemetry else {}),
        **({"safety": call.safety} if call.safety else {}),
        "fields_captured": call.fields_captured,
        "site_visit_requested": bool(req.get("siteVisitRequested")),
        "site_visit_preference": req.get("siteVisitPreference"),
        "callback_preference": req.get("callbackPreference"),
        "notes": req.get("notes") or lead.get("notes"),
        "started_at": call.started_at or lead.get("started_at"),
        "ended_at": call.ended_at or lead.get("ended_at"),
        "duration_sec": call.duration_sec if call.duration_sec is not None else lead.get("duration_sec"),
        "outcome": call.outcome or lead.get("outcome"),
        "updated_at": now,
    })
    configs = req.get("configurations") or []
    for c in configs:
        digits = "".join(ch for ch in str(c) if ch.isdigit())
        if digits:
            lead["bhk"] = int(digits[0])
            break
    if summary:
        lead["summary"] = summary
        lead["intent_score"] = int(qual.get("score") or 0)
        lead["band"] = qual.get("band")
    else:
        # Live estimate until the summariser scores it.
        lead["intent_score"] = max(lead.get("intent_score") or 0, min(60, call.fields_captured * 5))
    lead["status"] = (
        "PENDING_CONFIRMATION" if lead["site_visit_requested"]
        else "LIVE" if call.status == "in_progress"
        else "REQUESTED"
    )
    if lead["site_visit_requested"] and lead["site_visit_preference"] != previous_visit:
        lead.setdefault("activities", []).append({
            "type": "appointment",
            "message": f"Site visit requested for {lead['property_name'] or 'a property'} — {lead['site_visit_preference'] or 'time TBC'}",
            "timestamp": now,
        })
    if call.status != "in_progress" and not any(a.get("type") == "call_end" for a in lead.get("activities", [])):
        lead.setdefault("activities", []).append({"type": "call_end", "message": f"Call ended ({call.outcome or call.status})", "timestamp": now})

    _save_json(LEADS_FILE, leads_store)
    return {"lead": lead}


@router.get("/stats/summary")
async def leads_summary():
    total = len(leads_store)
    by_status = {}
    for lead in leads_store:
        s = lead["status"]
        by_status[s] = by_status.get(s, 0) + 1
    
    hot = len([l for l in leads_store if l["intent_score"] > 65])
    warm = len(
        [l for l in leads_store 
         if 30 < l["intent_score"] <= 65]
    )
    
    return {
        "total": total,
        "by_status": by_status,
        "hot_leads": hot,
        "warm_leads": warm,
        "cold_leads": total - hot - warm,
        "conversion_rate": (
            round(by_status.get("visited", 0) / total * 100, 1)
            if total > 0 else 0
        )
    }
