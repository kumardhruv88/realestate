from fastapi import APIRouter
from pathlib import Path
import json

router = APIRouter()

STATE_FILE = Path(__file__).parent.parent / "data" / "real" / "metadata" / "ingestion_state.json"

@router.get("/status")
async def get_scraper_status():
    """Returns the current state of scraper ingestion."""
    if not STATE_FILE.exists():
        return {"status": "No scraping jobs have been run yet.", "jobs": {}}
        
    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            state = json.load(f)
        return {"status": "Scraping state loaded successfully.", "jobs": state}
    except Exception as e:
        return {"status": "Error loading scraping state.", "error": str(e), "jobs": {}}
