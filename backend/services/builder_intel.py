"""
Builder Intelligence Service — lookup, scoring, and safety verdicts.
Mirrors the frontend builderData.ts for backend-authoritative checks.
"""

from typing import Optional

BUILDERS = [
    {"name": "DLF", "rating": 4.2, "reraComplaints": 12, "avgDelayMonths": 4, "completedProjects": 180, "ongoingProjects": 22, "verdict": "trusted", "verdictReason": "India's largest listed developer with 75-year track record. Minor delays in 2 projects but overall strong delivery history.", "positives": ["Strong resale value", "Transparent RERA compliance", "Premium construction quality", "Good after-sales service"], "concerns": ["Premium pricing", "Occasional 4–6 month delays", "Higher maintenance charges"]},
    {"name": "Supertech", "rating": 1.8, "reraComplaints": 847, "avgDelayMonths": 38, "completedProjects": 45, "ongoingProjects": 0, "verdict": "avoid", "verdictReason": "Supreme Court ordered demolition of Noida twin towers (Apex & Ceyane). 847 RERA complaints. Severe financial distress.", "positives": ["Previously competitive pricing"], "concerns": ["Supreme Court demolition order", "847 RERA complaints", "38-month average delay", "Company in financial distress"]},
    {"name": "Godrej Properties", "rating": 4.5, "reraComplaints": 3, "avgDelayMonths": 2, "completedProjects": 120, "ongoingProjects": 28, "verdict": "trusted", "verdictReason": "Excellent RERA compliance — only 3 complaints across 120+ projects. Consistent 2-month average delay (industry best).", "positives": ["Best-in-class RERA compliance", "Godrej brand trust", "Excellent construction quality", "Transparent pricing"], "concerns": ["Premium pricing", "Limited affordable options"]},
    {"name": "Prestige Group", "rating": 4.3, "reraComplaints": 8, "avgDelayMonths": 3, "completedProjects": 145, "ongoingProjects": 30, "verdict": "trusted", "verdictReason": "Bengaluru's most trusted developer now expanding nationally. Very low RERA complaint ratio.", "positives": ["Consistent delivery", "Premium quality finishes", "Good rental yield"], "concerns": ["Higher pricing in Bangalore", "Less established outside South India"]},
    {"name": "Lodha", "rating": 4.0, "reraComplaints": 156, "avgDelayMonths": 8, "completedProjects": 80, "ongoingProjects": 35, "verdict": "caution", "verdictReason": "156 RERA complaints primarily in Thane projects. Palava township delays affected brand perception.", "positives": ["Premium luxury brand", "Strong Mumbai presence", "Good amenities"], "concerns": ["156 RERA complaints", "8-month average delay", "Thane project delays well-documented"]},
    {"name": "Brigade Group", "rating": 4.2, "reraComplaints": 11, "avgDelayMonths": 4, "completedProjects": 95, "ongoingProjects": 18, "verdict": "trusted", "verdictReason": "South India's trusted developer with 35 years of history.", "positives": ["Trusted South India brand", "Mixed-use township expertise", "Good rental yield"], "concerns": ["Primarily South India presence"]},
    {"name": "Sobha", "rating": 4.4, "reraComplaints": 5, "avgDelayMonths": 2, "completedProjects": 130, "ongoingProjects": 25, "verdict": "trusted", "verdictReason": "Unique backward-integrated model ensures quality control. One of India's most reliable developers.", "positives": ["Backward-integrated construction", "Industry-best quality control", "Strong resale value"], "concerns": ["Limited pan-India presence", "Premium pricing only"]},
    {"name": "Tata Housing", "rating": 4.6, "reraComplaints": 2, "avgDelayMonths": 1, "completedProjects": 65, "ongoingProjects": 12, "verdict": "trusted", "verdictReason": "Tata brand — India's most trusted conglomerate. Near-zero RERA complaints.", "positives": ["Tata brand — highest trust", "Near-zero complaints", "1-month average delay", "Excellent resale value"], "concerns": ["Premium pricing", "Often oversubscribed at launch"]},
    {"name": "Mahindra Lifespaces", "rating": 4.1, "reraComplaints": 7, "avgDelayMonths": 3, "completedProjects": 55, "ongoingProjects": 10, "verdict": "trusted", "verdictReason": "Mahindra brand with focus on sustainability. Known for integrated townships.", "positives": ["Mahindra brand trust", "Green/sustainable focus", "Good delivery"], "concerns": ["Limited luxury offerings", "Fewer project launches than peers"]},
    {"name": "HDIL", "rating": 1.5, "reraComplaints": 482, "avgDelayMonths": 48, "completedProjects": 20, "ongoingProjects": 0, "verdict": "avoid", "verdictReason": "Promoters arrested in PMC Bank scam. Company virtually shut down. Do not invest.", "positives": [], "concerns": ["Promoter arrested — PMC Bank fraud", "482 RERA complaints", "48-month delay", "Company operations stopped"]},
    {"name": "Unitech", "rating": 1.6, "reraComplaints": 1200, "avgDelayMonths": 72, "completedProjects": 30, "ongoingProjects": 0, "verdict": "avoid", "verdictReason": "Supreme Court took control due to massive fraud. Promoters jailed.", "positives": [], "concerns": ["Promoters jailed — fraud", "1200+ RERA complaints", "72-month average delay", "Supreme Court supervision"]},
    {"name": "Omaxe", "rating": 2.8, "reraComplaints": 234, "avgDelayMonths": 18, "completedProjects": 48, "ongoingProjects": 8, "verdict": "caution", "verdictReason": "Multiple stalled projects in Delhi NCR. 234 RERA complaints. Verify RERA status before booking.", "positives": ["Affordable price points", "Established since 1989"], "concerns": ["234 RERA complaints", "18-month average delay", "Several stalled projects"]},
    {"name": "ATS Infrastructure", "rating": 4.0, "reraComplaints": 18, "avgDelayMonths": 5, "completedProjects": 35, "ongoingProjects": 8, "verdict": "trusted", "verdictReason": "Noida Expressway specialist with good delivery track record.", "positives": ["Noida Expressway expertise", "Good construction quality", "Strong resale value"], "concerns": ["Limited to Delhi NCR", "5-month average delay in some projects"]},
    {"name": "Kolte-Patil", "rating": 4.1, "reraComplaints": 14, "avgDelayMonths": 5, "completedProjects": 70, "ongoingProjects": 20, "verdict": "trusted", "verdictReason": "Pune's most established developer. Strong in mid-segment.", "positives": ["Pune market leader", "Good mid-segment value", "RERA compliant"], "concerns": ["Less established outside Pune"]},
]


def get_builder(name: str) -> Optional[dict]:
    """Fuzzy match builder by name."""
    lower = name.lower()
    return next(
        (b for b in BUILDERS if b["name"].lower() in lower or lower in b["name"].lower()),
        None,
    )


def is_risky(name: str) -> bool:
    """Quick check — True if avoid or caution verdict."""
    b = get_builder(name)
    return b is not None and b["verdict"] in ("avoid", "caution")


def get_all(verdict_filter: Optional[str] = None) -> list[dict]:
    """Return all builders, optionally filtered by verdict."""
    if verdict_filter:
        return [b for b in BUILDERS if b["verdict"] == verdict_filter]
    return BUILDERS
