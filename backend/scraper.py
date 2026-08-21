from curl_cffi import requests
import json
from bs4 import BeautifulSoup
import re

def scrape_99acres_cffi(city):
    print(f"Scraping {city}...")
    url = f"https://www.99acres.com/flats-in-{city}-ffid"
    # impersonate a browser to bypass cloudflare
    try:
        res = requests.get(url, impersonate="chrome110")
        print("Status:", res.status_code)
        
        soup = BeautifulSoup(res.text, 'html.parser')
        
        # Method 1: Extract JSON-LD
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
        
        if listings:
            print(f"Success! Found {len(listings)} listings via JSON-LD.")
            for l in listings[:2]:
                print(l.get('name', ''), l.get('description', '')[:50])
        else:
            print("No JSON-LD listings found. Finding DOM elements...")
            # Titles are often in h2 or specific classes
            titles = soup.find_all('a', id=re.compile('srp_tuple_property_title'))
            prices = soup.find_all('td', id=re.compile('srp_tuple_price'))
            print(f"Titles: {len(titles)}, Prices: {len(prices)}")
            if len(titles) == 0:
                print(res.text[:500])
    except Exception as e:
        print("Error:", e)

if __name__ == "__main__":
    scrape_99acres_cffi("gurgaon")
