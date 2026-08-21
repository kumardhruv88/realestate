import os
import json
import argparse
import tempfile
from datetime import datetime
from typing import List, Dict

from .validator import validate_property
from .deduplicator import assign_id
from .acres99_scraper import Acres99Scraper

# Constants
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "real")
NORMALIZED_DIR = os.path.join(DATA_DIR, "normalized")
METADATA_DIR = os.path.join(DATA_DIR, "metadata")
PROPERTIES_FILE = os.path.join(NORMALIZED_DIR, "properties.json")
STATE_FILE = os.path.join(METADATA_DIR, "ingestion_state.json")

def load_json(filepath: str, default=None):
    if not os.path.exists(filepath):
        return default if default is not None else []
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except json.JSONDecodeError:
        return default if default is not None else []

def save_json_atomic(filepath: str, data):
    """Saves JSON data atomically to prevent corruption."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    temp_fd, temp_path = tempfile.mkstemp(dir=os.path.dirname(filepath))
    with os.fdopen(temp_fd, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
    os.replace(temp_path, filepath)

def get_scraper(source: str):
    if source == "99acres":
        return Acres99Scraper()
    else:
        raise ValueError(f"Unknown source: {source}")

def main():
    parser = argparse.ArgumentParser(description="Real Estate Scraper Runner")
    parser.add_argument("--source", required=True, choices=["99acres"])
    parser.add_argument("--city", required=True, help="City to scrape")
    parser.add_argument("--limit", type=int, default=10, help="Limit of unique normalized listings")
    parser.add_argument("--dry-run", action="store_true", help="Do not save changes")
    
    args = parser.parse_args()
    
    print(f"Starting {args.source} ingestion for {args.city} (Limit: {args.limit})")
    if args.dry_run:
        print("[DRY RUN MODE - No data will be saved]")
        
    start_time = datetime.now()
    
    scraper = get_scraper(args.source)
    raw_listings = scraper.scrape(args.city, args.limit, args.dry_run)
    
    print(f"Extracted {len(raw_listings)} total raw listings.")
    
    # Process
    valid_listings = []
    rejected = 0
    
    for item in raw_listings:
        if validate_property(item):
            # assign ID and fingerprint
            item = assign_id(item)
            item["scraped_at"] = datetime.now().isoformat()
            item["first_seen_at"] = item["scraped_at"]
            item["last_seen_at"] = item["scraped_at"]
            valid_listings.append(item)
        else:
            rejected += 1
            
    print(f"Validated {len(valid_listings)} listings. Rejected: {rejected}")
    
    if args.dry_run:
        print("Dry run complete. Exiting.")
        return

    # Load existing data
    existing_properties = load_json(PROPERTIES_FILE, [])
    prop_map = {p["id"]: p for p in existing_properties}
    
    new_records = 0
    updated_records = 0
    duplicates_skipped = 0
    
    for prop in valid_listings:
        prop_id = prop["id"]
        if prop_id in prop_map:
            existing = prop_map[prop_id]
            # Simple deduplication strategy: update last_seen, maybe price
            existing["last_seen_at"] = prop["scraped_at"]
            existing["scraped_at"] = prop["scraped_at"]
            if existing.get("price") != prop.get("price") and prop.get("price") is not None:
                existing["price"] = prop["price"]
                existing["price_text"] = prop["price_text"]
                updated_records += 1
            else:
                duplicates_skipped += 1
            prop_map[prop_id] = existing
        else:
            prop_map[prop_id] = prop
            new_records += 1
            
    final_properties = list(prop_map.values())
    
    # Atomic save properties
    save_json_atomic(PROPERTIES_FILE, final_properties)
    
    execution_time = (datetime.now() - start_time).total_seconds()
    
    # Atomic save state
    state = load_json(STATE_FILE, {})
    job_key = f"{args.source}_{args.city}"
    
    state[job_key] = {
        "source": args.source,
        "city": args.city,
        "last_run": datetime.now().isoformat(),
        "last_success": datetime.now().isoformat(),
        "records_added": new_records,
        "records_updated": updated_records,
        "records_failed": rejected
    }
    
    save_json_atomic(STATE_FILE, state)
    
    # Report
    print("=" * 40)
    print(f"{args.source.upper()} INGESTION REPORT")
    print("=" * 40)
    print(f"City: {args.city}")
    print(f"Raw listings: {len(raw_listings)}")
    print(f"Valid listings: {len(valid_listings)}")
    print(f"Rejected: {rejected}")
    print(f"Duplicates (unchanged): {duplicates_skipped}")
    print(f"New records: {new_records}")
    print(f"Updated records: {updated_records}")
    print(f"Execution time: {execution_time:.2f}s")
    print("=" * 40)

if __name__ == "__main__":
    main()
