import hashlib
from typing import Dict, Any

def generate_fingerprint(prop: Dict[str, Any]) -> str:
    """
    Generates a deterministic fingerprint hash for a property.
    Uses source_url or source_listing_id if available.
    Falls back to hashing source + title + locality + price + area.
    """
    if prop.get("source_listing_id"):
        base_string = f"{prop.get('source')}_{prop.get('source_listing_id')}"
    elif prop.get("source_url"):
        base_string = f"{prop.get('source')}_{prop.get('source_url')}"
    else:
        # Fallback deterministic hash
        source = str(prop.get("source", ""))
        title = str(prop.get("title", "")).lower().strip()
        locality = str(prop.get("locality", "")).lower().strip()
        price = str(prop.get("price", ""))
        area = str(prop.get("area_sqft", ""))
        
        base_string = f"{source}|{title}|{locality}|{price}|{area}"
        
    return hashlib.sha256(base_string.encode('utf-8')).hexdigest()

def assign_id(prop: Dict[str, Any]) -> Dict[str, Any]:
    """
    Assigns a stable deterministic ID to the property.
    Format: SOURCE-HASH
    """
    fingerprint = generate_fingerprint(prop)
    source = str(prop.get("source", "UNKNOWN")).upper()
    prop["id"] = f"{source}-{fingerprint[:12]}"
    prop["fingerprint"] = fingerprint
    return prop
