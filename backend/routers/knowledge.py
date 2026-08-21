from fastapi import APIRouter, Request, Depends
from security.auth import rate_limit_dependency
import json
from pathlib import Path
from curl_cffi import requests as cffi_requests
from bs4 import BeautifulSoup
import re

router = APIRouter()

@router.get(
    "/articles", 
    dependencies=[Depends(rate_limit_dependency)]
)
async def get_articles(
    category: str = None, limit: int = 20
):
    articles_path = Path("./data/knowledge/buying_guide.json")
    if articles_path.exists():
        articles = json.loads(articles_path.read_text())
        if category:
            articles = [
                a for a in articles 
                if a.get("category") == category
            ]
        return {"articles": articles[:limit]}
    return {"articles": []}

@router.get("/market-guide/{city}")
async def city_guide(city: str, request: Request):
    kb = request.app.state.kb
    context = await kb.get_market_context(city)
    return {"city": city, "guide": context}

@router.get("/scrape", dependencies=[Depends(rate_limit_dependency)])
async def scrape_properties(city: str):
    # Try live scraping 99acres with curl_cffi
    url = f"https://www.99acres.com/flats-in-{city.lower()}-ffid"
    try:
        res = cffi_requests.get(url, impersonate="chrome110")
        soup = BeautifulSoup(res.text, 'html.parser')
        json_scripts = soup.find_all('script', type='application/ld+json')
        listings = []
        for script in json_scripts:
            try:
                data = json.loads(script.string)
                if isinstance(data, list):
                    for item in data:
                        if item.get('@type') in ['Product', 'Apartment', 'RealEstateListing']:
                            listings.append(item)
                elif isinstance(data, dict):
                    if data.get('@type') in ['Product', 'Apartment', 'RealEstateListing']:
                        listings.append(data)
                    elif data.get('@type') == 'ItemList':
                        for item in data.get('itemListElement', []):
                            if isinstance(item, dict) and 'item' in item:
                                listings.append(item['item'])
            except Exception:
                pass
        
        parsed_properties = []
        for l in listings[:10]: # Return top 10
            parsed_properties.append({
                "title": l.get('name', 'Premium Flat'),
                "priceLabel": "₹" + str(l.get('offers', {}).get('price', 'Call for Price')),
                "price": int(l.get('offers', {}).get('price', 10000000)),
                "location": city,
                "city": city,
                "bhk": 3, # Mock default since 99acres json-ld sometimes misses it
                "area": 1500,
                "status": "Ready to Move",
                "builder": "99acres Listing",
                "image": l.get('image', 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80')
            })
        
        return {"success": True, "properties": parsed_properties}
    except Exception as e:
        return {"success": False, "error": "Internal error retrieving properties", "properties": []}
