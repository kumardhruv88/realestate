"""
Market Intelligence Router — /api/v1/market
City trends, price indices, new launches, and investment zones.
"""

from fastapi import APIRouter, Query
from typing import Optional

router = APIRouter()


# ── Static market data (production: replace with DB/cache) ────────────────────

CITY_TRENDS = [
    {"city": "Delhi NCR", "slug": "delhi_ncr", "avgPricePSF": 8200, "yoyChange": 14.2, "quarterChange": 3.1, "topAreas": ["Sector 150 Noida", "Golf Course Ext", "Dwarka Expressway"], "demand": "high"},
    {"city": "Mumbai", "slug": "mumbai", "avgPricePSF": 22400, "yoyChange": 11.8, "quarterChange": 2.4, "topAreas": ["Lower Parel", "Andheri West", "Powai"], "demand": "very_high"},
    {"city": "Bangalore", "slug": "bangalore", "avgPricePSF": 7100, "yoyChange": 18.5, "quarterChange": 4.2, "topAreas": ["Whitefield", "Sarjapur Road", "Hebbal"], "demand": "very_high"},
    {"city": "Pune", "slug": "pune", "avgPricePSF": 5800, "yoyChange": 12.3, "quarterChange": 2.8, "topAreas": ["Koregaon Park", "Hadapsar", "Baner"], "demand": "high"},
    {"city": "Hyderabad", "slug": "hyderabad", "avgPricePSF": 6200, "yoyChange": 16.1, "quarterChange": 3.7, "topAreas": ["HITEC City", "Gachibowli", "Jubilee Hills"], "demand": "high"},
    {"city": "Chennai", "slug": "chennai", "avgPricePSF": 5400, "yoyChange": 9.2, "quarterChange": 1.9, "topAreas": ["OMR", "Anna Nagar", "Sholinganallur"], "demand": "moderate"},
]

PRICE_INDICES = {
    "delhi_ncr": [
        {"month": "Jan 2024", "index": 100},{"month": "Feb 2024", "index": 101.8},
        {"month": "Mar 2024", "index": 104.2},{"month": "Apr 2024", "index": 106.1},
        {"month": "May 2024", "index": 109.3},{"month": "Jun 2024", "index": 112.0},
        {"month": "Jul 2024", "index": 114.7},{"month": "Aug 2024", "index": 118.1},
    ],
    "bangalore": [
        {"month": "Jan 2024", "index": 100},{"month": "Feb 2024", "index": 103.2},
        {"month": "Mar 2024", "index": 107.4},{"month": "Apr 2024", "index": 111.2},
        {"month": "May 2024", "index": 115.8},{"month": "Jun 2024", "index": 119.0},
        {"month": "Jul 2024", "index": 123.4},{"month": "Aug 2024", "index": 128.1},
    ],
}

NEW_LAUNCHES = [
    {"id": "nl-001", "project": "The Prestige City — Noida", "builder": "Prestige Group", "location": "Sector 150, Noida", "type": "Apartment", "bhk": "3, 4 BHK", "price": "₹2.8 Cr onwards", "launchDate": "2024-08-01", "units": 280, "status": "Launched", "reraRegistered": True},
    {"id": "nl-002", "project": "Sobha Neopolis", "builder": "Sobha", "location": "Panathur, Bangalore", "type": "Apartment", "bhk": "3, 4 BHK", "price": "₹1.9 Cr onwards", "launchDate": "2024-07-15", "units": 450, "status": "Pre-Launch", "reraRegistered": True},
    {"id": "nl-003", "project": "DLF The Arbour", "builder": "DLF", "location": "Sector 63, Gurgaon", "type": "Apartment", "bhk": "4 BHK", "price": "₹6.5 Cr onwards", "launchDate": "2024-06-20", "units": 1137, "status": "Launched", "reraRegistered": True},
    {"id": "nl-004", "project": "Lodha Divino", "builder": "Lodha", "location": "Matunga, Mumbai", "type": "Apartment", "bhk": "2, 3 BHK", "price": "₹3.2 Cr onwards", "launchDate": "2024-08-10", "units": 196, "status": "Launched", "reraRegistered": False},
    {"id": "nl-005", "project": "Tata Neu Realty Gurgaon", "builder": "Tata Housing", "location": "Sector 113, Gurgaon", "type": "Apartment", "bhk": "2, 3, 4 BHK", "price": "₹1.7 Cr onwards", "launchDate": "2024-09-01", "units": 648, "status": "Upcoming", "reraRegistered": False},
]

INVESTMENT_ZONES = [
    {"zone": "Sector 150, Noida", "city": "Delhi NCR", "type": "Residential", "appreciation": "+22% (3yr)", "reason": "Formula 1 circuit, green sector, metro connectivity", "riskLevel": "low"},
    {"zone": "Whitefield, Bangalore", "city": "Bangalore", "type": "Residential", "appreciation": "+31% (3yr)", "reason": "IT hub, Metro Pink Line, premium rentals", "riskLevel": "low"},
    {"zone": "HITEC City, Hyderabad", "city": "Hyderabad", "type": "Residential/Commercial", "appreciation": "+27% (3yr)", "reason": "Pharma + IT corridor, no stamp duty for women buyers", "riskLevel": "low"},
    {"zone": "Baner-Balewadi, Pune", "city": "Pune", "type": "Residential", "appreciation": "+19% (3yr)", "reason": "Young professional demand, Balewadi stadium zone", "riskLevel": "moderate"},
    {"zone": "Thane, Mumbai", "city": "Mumbai", "type": "Residential", "appreciation": "+18% (3yr)", "reason": "Affordable vs Mumbai, Coastal Road connectivity boost", "riskLevel": "moderate"},
]


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/cities")
async def get_city_trends(city: Optional[str] = Query(None)):
    """Return city-level price trends and demand indicators."""
    if city:
        slug = city.lower().replace(" ", "_")
        match = next((c for c in CITY_TRENDS if c["slug"] == slug or c["city"].lower() == city.lower()), None)
        if not match:
            return {"detail": f"City '{city}' not found"}
        return match
    return {"cities": CITY_TRENDS, "total": len(CITY_TRENDS)}


@router.get("/price-index/{city_slug}")
async def get_price_index(city_slug: str):
    """Return monthly price index series for a city (base = Jan 2024 = 100)."""
    data = PRICE_INDICES.get(city_slug)
    if not data:
        # Return flat line if no data
        data = [{"month": f"Month {i+1}", "index": 100} for i in range(8)]
    return {"city": city_slug, "base": "Jan 2024 = 100", "series": data}


@router.get("/launches")
async def get_new_launches(
    city: Optional[str] = Query(None),
    rera_only: bool = Query(False),
    limit: int = Query(10),
):
    """Return upcoming and recent property launches."""
    launches = NEW_LAUNCHES
    if city:
        launches = [l for l in launches if city.lower() in l["location"].lower()]
    if rera_only:
        launches = [l for l in launches if l["reraRegistered"]]
    return {"launches": launches[:limit], "total": len(launches)}


@router.get("/investment-zones")
async def get_investment_zones(
    city: Optional[str] = Query(None),
    risk: Optional[str] = Query(None),  # low | moderate | high
):
    """Return high-yield investment micro-markets."""
    zones = INVESTMENT_ZONES
    if city:
        zones = [z for z in zones if city.lower() in z["city"].lower()]
    if risk:
        zones = [z for z in zones if z["riskLevel"] == risk]
    return {"zones": zones, "total": len(zones)}


@router.get("/summary")
async def get_market_summary():
    """High-level market pulse for the Market page hero."""
    return {
        "headline": "India Real Estate Q3 2024",
        "pan_india_appreciation": "+14.7% YoY",
        "total_launches_q3": 18240,
        "nri_investment_usd_bn": 13.1,
        "top_gainer_city": "Bangalore",
        "top_gainer_yoy": "+18.5%",
        "hottest_segment": "3BHK Premium",
        "avg_ticket_size_cr": 1.85,
    }
