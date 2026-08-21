from typing import Dict, Any, List

def validate_property(prop: Dict[str, Any]) -> bool:
    """
    Validates a normalized property against the minimum required schema.
    Returns True if valid, False if rejected.
    """
    if not prop:
        return False
        
    # Minimum required fields
    if not prop.get("title") or not str(prop["title"]).strip():
        return False
        
    if not prop.get("source") or not prop.get("source_url"):
        return False
        
    if not prop.get("city") and not prop.get("locality"):
        return False
        
    if not prop.get("property_type"):
        return False
        
    # Basic numeric validations
    if prop.get("price") is not None:
        if not isinstance(prop["price"], (int, float)) or prop["price"] <= 0:
            return False
            
    if prop.get("area_sqft") is not None:
        if not isinstance(prop["area_sqft"], (int, float)) or prop["area_sqft"] <= 0:
            return False
            
    if prop.get("bedrooms") is not None:
        if not isinstance(prop["bedrooms"], (int, float)) or prop["bedrooms"] < 0:
            return False

    return True
