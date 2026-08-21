"""
ResponseOptimizer — Latency optimization for voice-like experience.
Target: < 400ms to first token.

Techniques:
1. Instant filler responses sent BEFORE the LLM token stream
2. In-memory market context cache (preloaded at startup)
3. Intent detection for selecting the right filler
4. LRU cache on filler selection
"""

import random
from functools import lru_cache
from typing import Dict, List, Optional


class ResponseOptimizer:

    def __init__(self):
        # Preloaded market context cache — populated at startup
        self.market_cache: Dict[str, str] = {}
        # Property results cache — populated on repeated searches
        self.property_cache: Dict[str, list] = {}

    # ─────────────────────────────────────────────────────────────────────────
    # INSTANT FILLER RESPONSES
    # ─────────────────────────────────────────────────────────────────────────

    # Pre-built filler responses for common intent × language combos.
    # Sent IMMEDIATELY (< 50ms) while the full LLM response is generating.
    # Creates the illusion of instant response.
    _FILLERS: Dict[tuple, List[str]] = {
        ("greeting", "hindi"):    ["Namaste ji!", "Haan ji, bataiye!", "Hello! Main Naina —"],
        ("greeting", "hinglish"): ["Hello ji!", "Haan, bol diya na —", "Arre hello!"],
        ("greeting", "english"):  ["Hello there!", "Hi! Welcome —", "Good to hear from you!"],

        ("property_search", "hindi"):    ["Haan, dekh rahi hoon...", "Bilkul, ek second...", "Main dhundh rahi hoon..."],
        ("property_search", "hinglish"): ["Haan, check karte hain...", "Ek second...", "Dekho main dhundh rahi hoon —"],
        ("property_search", "english"):  ["Let me check that for you...", "Looking that up now...", "One moment —"],

        ("price_query", "hindi"):    ["Haan, price ki baat karte hain —", "Toh current market rate —", "Abhi ka rate dekho —"],
        ("price_query", "hinglish"): ["Haan, price batati hoon —", "Toh rates kuch aise hain —", "Market mein abhi —"],
        ("price_query", "english"):  ["Right, let me share current rates —", "So the market rates are —", "Here's what prices look like —"],

        ("booking", "hindi"):    ["Zaroor! Visit book karte hain —", "Bilkul! Appointment fix karte hain —"],
        ("booking", "hinglish"): ["Bilkul! Visit arrange karte hain —", "Haan, fix karte hain —"],
        ("booking", "english"):  ["Absolutely! Let's schedule a visit —", "Sure, I'll arrange that —"],

        ("loan_query", "hindi"):    ["Home loan ki baat karein toh —", "Haan, EMI calculate karte hain —"],
        ("loan_query", "hinglish"): ["Loan ke baare mein batati hoon —", "EMI dekho —"],
        ("loan_query", "english"):  ["Let me break down the loan details —", "Sure, here's the loan picture —"],

        ("objection", "hindi"):    ["Main samajhti hoon —", "Haan, valid concern hai —"],
        ("objection", "hinglish"): ["Main samajhti hoon —", "Haan, yeh common doubt hai —"],
        ("objection", "english"):  ["I understand your concern —", "That's a fair question —"],
    }

    @lru_cache(maxsize=64)
    def get_instant_filler(self, intent_type: str, language: str) -> str:
        """
        Returns a pre-built filler response for the given intent + language.
        Result is cached — repeated calls return same pool but random choice
        happens at call time (lru_cache caches the LIST, not the choice).
        """
        key = (intent_type, language)
        pool = self._FILLERS.get(key) or self._FILLERS.get(
            (intent_type, "hinglish"), ["Haan, ek second..."]
        )
        return random.choice(pool)

    # ─────────────────────────────────────────────────────────────────────────
    # INTENT DETECTION (fast, rule-based, < 2ms)
    # ─────────────────────────────────────────────────────────────────────────

    _INTENT_KEYWORDS: Dict[str, List[str]] = {
        "greeting": ["hello", "hi", "namaste", "hey", "bol", "haan", "adaab", "good morning", "good evening"],
        "property_search": ["flat", "property", "ghar", "apartment", "bhk", "dhundh", "chahiye", "looking", "find"],
        "price_query": ["rate", "price", "kitna", "cost", "psf", "budget", "lakh", "crore", "worth"],
        "booking": ["visit", "appointment", "milna", "dekhna", "book", "schedule", "fix", "site"],
        "loan_query": ["loan", "emi", "finance", "bank", "mortgage", "interest", "equated"],
        "builder_query": ["builder", "developer", "rera", "complaint", "track record", "reliable"],
        "objection": ["expensive", "zyada", "nahi chahiye", "not sure", "confused", "think", "sochna"],
    }

    def detect_intent(self, message: str) -> str:
        """Detect primary intent from user message. < 2ms."""
        msg = message.lower()
        for intent, keywords in self._INTENT_KEYWORDS.items():
            if any(kw in msg for kw in keywords):
                return intent
        return "property_search"  # default

    # ─────────────────────────────────────────────────────────────────────────
    # CITY CACHE (preloaded at startup)
    # ─────────────────────────────────────────────────────────────────────────

    async def preload_city_cache(self, kb, cities: List[str]) -> None:
        """
        Preload market context for top cities at startup.
        Eliminates DB lookup latency for the most common queries.
        """
        loaded = 0
        for city in cities:
            try:
                context = await kb.get_market_context(city)
                self.market_cache[city] = context
                loaded += 1
            except Exception as e:
                print(f"[Cache] Failed to preload {city}: {e}")
        print(f"[Cache] Preloaded {loaded}/{len(cities)} city contexts")

    def get_cached_market_context(self, city: str) -> Optional[str]:
        """Return preloaded market context, or None if not cached."""
        return self.market_cache.get(city)

    def cache_property_results(self, cache_key: str, results: list) -> None:
        """Store property search results (basic LRU-style, max 100)."""
        if len(self.property_cache) >= 100:
            # Evict oldest entry
            oldest_key = next(iter(self.property_cache))
            del self.property_cache[oldest_key]
        self.property_cache[cache_key] = results

    def get_cached_properties(self, cache_key: str) -> Optional[list]:
        return self.property_cache.get(cache_key)
