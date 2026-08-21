from abc import ABC, abstractmethod
from typing import List, Dict

class BaseScraper(ABC):
    """Abstract base class for all property scrapers."""

    @abstractmethod
    def scrape(self, city: str, limit: int, dry_run: bool = False) -> List[Dict]:
        """
        Scrapes properties for a given city up to a limit of UNIQUE normalized listings.
        Must respect rate limits, implement pagination, and yield/return structured data.
        """
        pass
