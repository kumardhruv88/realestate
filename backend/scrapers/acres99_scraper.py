import time
import json
import random
from typing import List, Dict, Any
from bs4 import BeautifulSoup
from curl_cffi import requests
from .base_scraper import BaseScraper
from .normalizer import normalize_property

class Acres99Scraper(BaseScraper):
    """Scraper implementation for 99acres."""
    
    def __init__(self):
        self.source = "99acres"
        self.base_url = "https://www.99acres.com"

    def scrape(self, city: str, limit: int, dry_run: bool = False) -> List[Dict]:
        listings = []
        page = 1
        
        while len(listings) < limit:
            print(f"[{self.source}] Scraping {city} - Page {page}...")
            
            # Construct pagination url
            # e.g., flats-in-noida-ffid-page-2
            if page == 1:
                url = f"{self.base_url}/flats-in-{city.lower()}-ffid"
            else:
                url = f"{self.base_url}/flats-in-{city.lower()}-ffid-page-{page}"
                
            try:
                res = requests.get(
                    url,
                    impersonate="chrome110",
                    timeout=15
                )
            except Exception as e:
                print(f"[{self.source}] Request failed: {e}")
                break
                
            if res.status_code == 404:
                print(f"[{self.source}] Reached end of pagination (404).")
                break
            elif res.status_code != 200:
                print(f"[{self.source}] HTTP Error {res.status_code}. Stopping.")
                break
                
            # Write out raw responses for verification
            import os
            import datetime
            raw_dir = os.path.join(os.path.dirname(__file__), "..", "data", "real", "raw")
            os.makedirs(raw_dir, exist_ok=True)
            timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            raw_path = os.path.join(raw_dir, f"{self.source}_{city}_{page}_{timestamp}.html")
            with open(raw_path, "w", encoding="utf-8") as f:
                f.write(res.text)

            raw_items = self._extract_listings(res.text)
            
            if not raw_items:
                print(f"[{self.source}] No listings found on page {page}. Stopping.")
                break
                
            new_this_page = 0
            for item in raw_items:
                # Basic check to avoid complete junk
                if not item:
                    continue
                    
                # Normalize
                normalized = normalize_property(item, self.source)
                listings.append(normalized)
                new_this_page += 1
                
                if len(listings) >= limit:
                    break
                    
            print(f"[{self.source}] Found {new_this_page} listings on page {page}.")
            
            if new_this_page == 0:
                print(f"[{self.source}] Extracted 0 valid listings. Ending pagination.")
                break
                
            page += 1
            
            # Rate limiting
            if len(listings) < limit:
                delay = random.uniform(2, 5)
                print(f"[{self.source}] Sleeping {delay:.2f}s...")
                time.sleep(delay)
                
        return listings

    def _extract_listings(self, html: str) -> List[Dict[str, Any]]:
        """
        Implements multiple extraction strategies:
        1. JSON-LD (basic info)
        2. Embedded JSON/state (rich info)
        3. DOM extraction fallback
        """
        import re
        raw_items = []
        soup = BeautifulSoup(html, 'html.parser')
        
        # Strategy 1: Embedded JSON state (Richer Info, Priority)
        try:
            scripts = soup.find_all('script')
            for script in scripts:
                if script.string and 'window.__initialData__=' in script.string:
                    text = script.string.replace('window.__initialData__=', '').strip()
                    # It might have a trailing semicolon and another statement, so we split at the first '};'
                    idx = text.find('};')
                    if idx != -1:
                        text = text[:idx+1]
                    
                    data = json.loads(text)
                    props = data.get('srp', {}).get('pageData', {}).get('properties', [])
                    for p in props:
                        if p.get("PROP_ID"):
                            raw_items.append(self._parse_initial_data_prop(p))
                    break
        except Exception as e:
            print(f"[{self.source}] Failed initialData extraction: {e}")

        # Strategy 2: JSON-LD (Fallback if Strategy 1 fails)
        if not raw_items:
            json_scripts = soup.find_all('script', type='application/ld+json')
            for script in json_scripts:
                try:
                    data = json.loads(script.string)
                    if isinstance(data, list):
                        for item in data:
                            if item.get('@type') in ['Product', 'Apartment', 'RealEstateListing']:
                                raw_items.append(self._parse_json_ld(item))
                    elif isinstance(data, dict):
                        if data.get('@type') in ['Product', 'Apartment', 'RealEstateListing']:
                            raw_items.append(self._parse_json_ld(data))
                        elif data.get('@type') == 'ItemList':
                            for item in data.get('itemListElement', []):
                                if isinstance(item, dict) and 'item' in item:
                                    raw_items.append(self._parse_json_ld(item['item']))
                except Exception:
                    pass
                    
        # Strategy 3: Generic DOM (Fallback)
        if not raw_items:
            cards = soup.find_all('div', class_=lambda c: c and ('projectTuple' in c or 'srpTuple' in c))
            for card in cards:
                try:
                    title_elem = card.find(['h2', 'a'], class_=lambda c: c and 'title' in c.lower())
                    price_elem = card.find(class_=lambda c: c and 'price' in c.lower())
                    loc_elem = card.find(class_=lambda c: c and 'loc' in c.lower())
                    
                    if title_elem:
                        raw_items.append({
                            "title": title_elem.get_text(strip=True),
                            "price_text": price_elem.get_text(strip=True) if price_elem else "",
                            "locality": loc_elem.get_text(strip=True) if loc_elem else ""
                        })
                except Exception:
                    pass

        return raw_items

    def _parse_initial_data_prop(self, p: Dict) -> Dict[str, Any]:
        """Convert initialData property format to our raw format."""
        raw = {
            "source_listing_id": p.get("PROP_ID", ""),
            "title": p.get("PROP_HEADING", ""),
            "url": p.get("PROP_DETAILS_URL", ""),
            "city": p.get("CITY", ""),
            "locality": p.get("LOCALITY_WO_CITY", ""),
            "address": f"{p.get('LOCALITY_WO_CITY', '')}, {p.get('CITY', '')}",
            "price_text": p.get("FORMATTED_PRICE", ""),
            "price": p.get("PRICE", ""),
            "bedrooms": p.get("BEDROOM_NUM", ""),
            "bathrooms": p.get("BATHROOM_NUM", ""),
            "area_sqft": p.get("SUPERBUILTUP_SQFT") or p.get("AREA", ""),
            "furnishing": p.get("FURNISH", ""),
            "property_age": p.get("AGE", ""),
            "builder": p.get("BUILDING_NAME", ""),
            "project_name": p.get("PROP_NAME", ""),
            "broker_name": p.get("CONTACT_NAME", ""),
            "broker_company": p.get("CONTACT_COMPANY_NAME", ""),
            "images": [img.get("url") for img in p.get("PROPERTY_IMAGES", []) if isinstance(img, dict)] if p.get("PROPERTY_IMAGES") else []
        }
        return raw

    def _parse_json_ld(self, item: Dict) -> Dict[str, Any]:
        """Convert JSON-LD RealEstateListing format to our raw format."""
        raw = {
            "title": item.get("name", ""),
            "url": item.get("url", ""),
            "description": item.get("description", "")
        }
        
        # Price extraction from offers
        offers = item.get("offers", {})
        if isinstance(offers, dict):
            price = offers.get("price")
            currency = offers.get("priceCurrency")
            if price:
                raw["price_text"] = f"{price} {currency}"
                raw["price"] = price
                
        # Address extraction
        address = item.get("address", {})
        if isinstance(address, dict):
            raw["city"] = address.get("addressLocality", "")
            raw["locality"] = address.get("streetAddress", "")
            raw["address"] = f"{raw.get('locality')}, {raw.get('city')}"
            
        return raw
