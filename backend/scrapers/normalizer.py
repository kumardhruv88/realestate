import re
from typing import Dict, Any

def normalize_city(city: str) -> str:
    """Normalizes city names to prevent duplication."""
    c = city.strip().lower()
    mapping = {
        'gurgaon': 'Gurugram',
        'bangalore': 'Bengaluru',
        'bombay': 'Mumbai'
    }
    return mapping.get(c, city.strip().title())

def _safe_float(val: Any) -> float:
    if val is None or val == "":
        return None
    try:
        import re
        if isinstance(val, str):
            # Extract first numeric part
            numbers = re.findall(r"[\d\.]+", val)
            if numbers:
                return float(numbers[0])
        return float(val)
    except (ValueError, TypeError):
        return None

def parse_price(price_text: str) -> Dict[str, Any]:
    """Parses raw price text into numeric values and structure."""
    if not price_text:
        return {"price": None, "currency": "INR", "price_unit": "unknown"}
    
    pt = price_text.upper().replace(",", "").replace("₹", "").strip()
    
    price_unit = "sale"
    if "MONTH" in pt or "/MO" in pt:
        price_unit = "monthly_rent"
        
    # Extract numbers
    numbers = re.findall(r"[\d\.]+", pt)
    if not numbers:
        return {"price": None, "currency": "INR", "price_unit": price_unit}
        
    val = float(numbers[0])
    
    if "CR" in pt or "CRORE" in pt:
        val *= 10000000
    elif "LAKH" in pt or "LAC" in pt or "L" in pt:
        val *= 100000
    elif "K" in pt:
        val *= 1000
        
    return {
        "price": int(val),
        "currency": "INR",
        "price_unit": price_unit
    }

def normalize_property(raw_prop: Dict[str, Any], source: str) -> Dict[str, Any]:
    """Normalizes a raw property into the standard schema."""
    
    city_raw = raw_prop.get("city", "")
    price_info = parse_price(raw_prop.get("price_text", ""))
    
    return {
        "id": None, # Will be generated in deduplicator
        "source": source,
        "source_url": raw_prop.get("url", ""),
        "source_listing_id": raw_prop.get("source_id", ""),
        "title": str(raw_prop.get("title", "")).strip(),
        
        "property_type": raw_prop.get("property_type", "Unknown"),
        "listing_type": raw_prop.get("listing_type", "sale/rent"),
        
        "city": normalize_city(city_raw),
        "source_city": city_raw,
        "locality": str(raw_prop.get("locality", "")).strip(),
        "sub_locality": str(raw_prop.get("sub_locality", "")).strip(),
        "address": str(raw_prop.get("address", "")).strip(),
        
        "price": price_info["price"],
        "price_text": raw_prop.get("price_text", ""),
        
        "price_per_sqft": _safe_float(raw_prop.get("price_per_sqft")),
        "area_sqft": _safe_float(raw_prop.get("area_sqft")),
        
        "bedrooms": _safe_float(raw_prop.get("bedrooms")),
        "bathrooms": _safe_float(raw_prop.get("bathrooms")),
        
        "floor": _safe_float(raw_prop.get("floor")),
        "total_floors": _safe_float(raw_prop.get("total_floors")),
        
        "furnishing": raw_prop.get("furnishing", ""),
        "possession": raw_prop.get("possession", ""),
        "status": raw_prop.get("status", ""),
        
        "builder": raw_prop.get("builder", ""),
        "project_name": raw_prop.get("project_name", ""),
        "property_age": raw_prop.get("property_age", ""),
        
        "amenities": raw_prop.get("amenities", []),
        "images": raw_prop.get("images", []),
        
        "latitude": raw_prop.get("latitude", None),
        "longitude": raw_prop.get("longitude", None),
        
        "rera_verified": raw_prop.get("rera_verified", None),
        
        "broker_name": raw_prop.get("broker_name", None),
        "broker_company": raw_prop.get("broker_company", None),
        "broker_phone": raw_prop.get("broker_phone", None),
        
        "scraped_at": None, # Set during save
        "is_real_listing": True
    }
