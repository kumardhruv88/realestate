"""
Properties Router — /api/v1/properties
Search, filter, detail, and compare real estate listings.
"""

import json
import os
from pathlib import Path
from fastapi import APIRouter, Query, HTTPException, Request
from pydantic import BaseModel
from typing import Optional

router = APIRouter()
DATA_DIR = Path(__file__).parent.parent / "data" / "properties"


# ── Data loader (delegated to KnowledgeBaseService) ─────────────────────────

def _get_kb_properties(request):
    """Fetch properties from the unified knowledge base state."""
    kb = request.app.state.kb
    return list(kb._properties.values())



# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/")
async def list_properties(
    request: Request,
    city: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    bhk: Optional[int] = Query(None),
    min_price: Optional[int] = Query(None),
    max_price: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    sort: Optional[str] = Query("newest"),  # price-asc | price-desc | newest | area-asc
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    nri_eligible: Optional[bool] = Query(None),
    rera_verified: Optional[bool] = Query(None),
    source: Optional[str] = Query(None),
    locality: Optional[str] = Query(None),
):
    """
    List and filter properties with pagination.
    City slug: delhi_ncr | mumbai | bangalore | pune | hyderabad
    """
    props = request.app.state.kb.search_properties(
        city=city.replace("_", " ") if city else None,
        property_type=type,
        bhk=bhk,
        min_price=min_price,
        max_price=max_price,
        source=source,
        locality=locality
    )

    # Filters not handled by search_properties
    if status:
        props = [p for p in props if p.get("status", "").lower() == status.lower()]
    if nri_eligible is not None:
        props = [p for p in props if p.get("nriEligible", True) == nri_eligible]
    if rera_verified is not None:
        props = [p for p in props if p.get("verified", False) == rera_verified]

    # Sort
    if sort == "price-asc":
        props.sort(key=lambda p: p.get("price", 0))
    elif sort == "price-desc":
        props.sort(key=lambda p: p.get("price", 0), reverse=True)
    elif sort == "area-asc":
        props.sort(key=lambda p: p.get("area", 0))
    else:  # newest
        props.sort(key=lambda p: p.get("listedAt", ""), reverse=True)

    total = len(props)
    start = (page - 1) * limit
    paginated = props[start : start + limit]

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
        "properties": paginated,
    }


@router.get("/search")
async def search_properties(
    request: Request,
    q: str = Query(..., min_length=2),
    city: Optional[str] = Query(None),
    limit: int = Query(10),
):
    """
    Semantic / keyword search across property titles, locations, builders.
    Returns top-N matches ranked by relevance.
    """
    props = _get_kb_properties(request)
    if city:
        city_slug = city.lower().replace("_", " ")
        props = [p for p in props if p.get("city", "").lower() == city_slug or p.get("source_city", "").lower() == city_slug]
    
    q_lower = q.lower()

    results = []
    for p in props:
        score = 0
        title = p.get("title", "").lower()
        location = p.get("location", "").lower()
        builder = p.get("builder", "").lower()
        if q_lower in title: score += 10
        if q_lower in location: score += 7
        if q_lower in builder: score += 5
        # keyword proximity
        for word in q_lower.split():
            if word in title: score += 3
            if word in location: score += 2
        if score > 0:
            results.append({**p, "_score": score})

    results.sort(key=lambda x: x["_score"], reverse=True)
    return {"query": q, "results": results[:limit]}


@router.get("/{property_id}")
async def get_property(request: Request, property_id: str):
    """Return full property detail by ID."""
    all_props = _get_kb_properties(request)
    prop = next((p for p in all_props if p.get("id") == property_id), None)
    if not prop:
        raise HTTPException(status_code=404, detail=f"Property '{property_id}' not found")
    return prop


@router.post("/compare")
async def compare_properties(request: Request, body: dict):
    """
    Accept a list of property IDs and return side-by-side comparison data
    with BEST column highlighting for key metrics.
    """
    ids: list[str] = body.get("ids", [])
    if len(ids) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 property IDs")
    if len(ids) > 3:
        raise HTTPException(status_code=400, detail="Maximum 3 properties can be compared")

    all_props = _get_kb_properties(request)
    selected = [p for p in all_props if p.get("id") in ids]

    if len(selected) < 2:
        raise HTTPException(status_code=404, detail="One or more properties not found")

    # Compute BEST per metric
    best = {}
    if len(selected) > 1:
        best["pricePerSqft"] = min(selected, key=lambda p: p.get("pricePerSqft", 9999))["id"]
        best["area"] = max(selected, key=lambda p: p.get("area", 0))["id"]
        best["parking"] = max(selected, key=lambda p: p.get("parking", 0))["id"]

    return {"properties": selected, "best": best}
