"""
Intent Engine Service â€” mirrors the frontend intentScoring.ts logic in Python.
Provides backend-authoritative intent scoring for the Leads dashboard.
"""

from typing import Optional

WEIGHTS = {
    "budgetSpecified": 20,
    "locationSpecified": 15,
    "bhkSpecified": 10,
    "timelineUrgent": 25,
    "priceNegotiating": 20,
    "brokerContactRequested": 30,
    "appointmentRequested": 35,
    "returnVisitor": 15,
    "questionsAboutLoan": 10,
    "questionsAboutPossession": 15,
}

URGENT_WORDS = ["jaldi", "urgent", "asap", "abhi", "immediate", "next month", "shifting", "this month", "iss mahine"]
NEGOTIATE_WORDS = ["negotiate", "negotiable", "kam karo", "discount", "best price", "final price", "offer"]
BROKER_WORDS = ["broker", "contact", "call me", "phone", "reach out", "connect", "number dena"]
APPOINTMENT_WORDS = ["visit", "appointment", "site visit", "dekhna hai", "milna", "book", "schedule"]
LOAN_WORDS = ["loan", "emi", "home loan", "mortgage", "bank", "finance", "interest rate"]
POSSESSION_WORDS = ["possession", "handover", "ready", "when complete", "kabhi milega", "delivery"]


def score_messages(messages: list[dict], session: dict = None) -> dict:
    """
    Score intent signals from a list of messages.
    Messages: [{role: "user" | "elena", text: "..."}]
    Session: {isReturnVisitor: bool, city: str, bhk: int, budget: int}
    """
    session = session or {}
    all_text = " ".join(m.get("text", "").lower() for m in messages)

    budget_specified = bool(
        __import__("re").search(r"\d+\s*(lakh|lac|crore|cr\b|l\b)", all_text) or session.get("budget")
    )
    location_specified = bool(
        __import__("re").search(
            r"noida|gurgaon|gurugram|delhi|mumbai|bangalore|bengaluru|pune|hyderabad|sector|locality|area",
            all_text
        ) or session.get("city")
    )
    bhk_specified = bool(
        __import__("re").search(r"\d\s*bhk|\d\s*bedroom", all_text) or session.get("bhk")
    )
    timeline_urgent = any(w in all_text for w in URGENT_WORDS)
    price_negotiating = any(w in all_text for w in NEGOTIATE_WORDS)
    broker_contact = any(w in all_text for w in BROKER_WORDS)
    appointment = any(w in all_text for w in APPOINTMENT_WORDS)
    return_visitor = bool(session.get("isReturnVisitor"))
    loan_questions = any(w in all_text for w in LOAN_WORDS)
    possession_questions = any(w in all_text for w in POSSESSION_WORDS)

    signals_map = {
        "budgetSpecified": budget_specified,
        "locationSpecified": location_specified,
        "bhkSpecified": bhk_specified,
        "timelineUrgent": timeline_urgent,
        "priceNegotiating": price_negotiating,
        "brokerContactRequested": broker_contact,
        "appointmentRequested": appointment,
        "returnVisitor": return_visitor,
        "questionsAboutLoan": loan_questions,
        "questionsAboutPossession": possession_questions,
    }

    score = 0
    triggered = []
    for key, active in signals_map.items():
        if active:
            score += WEIGHTS[key]
            triggered.append(key)

    score = min(100, score)
    label = "cold" if score <= 30 else "warm" if score <= 65 else "hot"
    color = "#6B6560" if label == "cold" else "#D4922A" if label == "warm" else "#B5481A"

    return {
        "score": score,
        "label": label,
        "color": color,
        "signals": triggered,
    }
