"""
FastLanguageDetector — ultra-fast language detection.
Target: < 5ms. No external API calls. Pure rule-based.
Detects: Hindi | Hinglish | English | Punjabi | Tamil | Telugu
Also detects: emotion, formality, script.
"""

import re
from dataclasses import dataclass


@dataclass
class LanguageResult:
    primary: str        # "hindi" | "english" | "hinglish" | "punjabi" | "tamil" | "telugu"
    confidence: float   # 0.0 to 1.0
    formality: str      # "formal" | "casual"
    emotion: str        # "neutral" | "excited" | "worried" | "frustrated" | "rushed"
    script: str         # "devanagari" | "latin" | "mixed"


class FastLanguageDetector:

    # Core Hindi function words — very common in Hinglish too
    HINDI_WORDS = frozenset({
        "hai", "hain", "kya", "mein", "ka", "ki", "ke",
        "aur", "se", "ko", "ek", "nahi", "ho", "tha",
        "thi", "the", "jo", "ya", "par", "toh", "bhi",
        "hoon", "hun", "chahiye", "chahie", "lagta",
        "milega", "karo", "batao", "dekho", "acha", "achha",
        "bilkul", "zaroor", "namaste", "ji", "bhai",
        "yaar", "dost", "ghar", "flat", "makaan",
        "lakh", "crore", "rupaye", "abhi", "jaldi",
        "thoda", "bahut", "kitna", "woh", "yeh", "iss",
        "uska", "unka", "humara", "tumhara", "aapka",
        "nahi", "kyunki", "isliye", "matlab", "samajh",
        "sochna", "karna", "hona", "milna", "aana", "jaana"
    })

    # Multi-word regional language markers (check before splitting)
    PUNJABI_MARKERS = frozenset({
        "ki gal", "sat sri akal", "waheguru", "oye hoye",
        "chandigarh", "mohali", "amritsar", "ludhiana",
        "sardaar", "tussi", "oye"
    })

    TAMIL_MARKERS = frozenset({
        "vanakkam", "naan", "romba", "madras",
        "chennai", "coimbatore", "anna", "amma"
    })

    TELUGU_MARKERS = frozenset({
        "bagundi", "ela undi", "meeru", "nenu",
        "hyderabad", "andi", "namaskaaram", "bava"
    })

    EMOTION_MARKERS: dict = {
        "excited": {
            "amazing", "love", "perfect", "wah", "great",
            "excellent", "bahut achha", "awesome", "superb",
            "zabardast", "mast", "sahi", "best"
        },
        "worried": {
            "tension", "scared", "worried", "confused",
            "samajh nahi", "kya karon", "help", "darr",
            "problem", "tension mat", "pata nahi", "risk"
        },
        "frustrated": {
            "frustrated", "itna time", "kuch nahi", "bura",
            "mushkil", "bahut zyada", "pareshan", "thak gaya",
            "thak gayi", "bore", "irritating"
        },
        "rushed": {
            "jaldi", "asap", "urgent", "abhi", "immediately",
            "jald se jald", "quick", "fast", "turant", "iss waqt"
        }
    }

    FORMAL_MARKERS = frozenset({
        "sir", "madam", "please", "ji", "aap", "kindly",
        "request", "respectfully", "dear", "regards"
    })

    # Compiled regex for Devanagari (Hindi script)
    _DEVANAGARI_RE = re.compile(r'[\u0900-\u097F]')
    _WORD_RE = re.compile(r'\b\w+\b')

    def detect(self, text: str) -> LanguageResult:
        """
        Detects language in < 5ms using rule-based approach.
        No model loading. No API calls.
        """
        if not text or not text.strip():
            return LanguageResult(
                primary="hinglish",
                confidence=0.5,
                formality="casual",
                emotion="neutral",
                script="latin"
            )

        text_lower = text.lower().strip()
        words = set(self._WORD_RE.findall(text_lower))

        # Check for Devanagari script (instant O(1))
        has_devanagari = bool(self._DEVANAGARI_RE.search(text))

        # ── Regional language detection (multi-word first) ─────────────
        primary = self._detect_regional(text_lower, words, has_devanagari)

        # ── Emotion detection ──────────────────────────────────────────
        emotion = self._detect_emotion(text_lower, words)

        # ── Formality detection ────────────────────────────────────────
        formality = "formal" if (self.FORMAL_MARKERS & words) else "casual"

        # ── Script ────────────────────────────────────────────────────
        if has_devanagari:
            script = "devanagari"
        elif primary == "hinglish":
            script = "mixed"
        else:
            script = "latin"

        # ── Confidence ────────────────────────────────────────────────
        confidence = 0.95 if has_devanagari else 0.80

        return LanguageResult(
            primary=primary,
            confidence=confidence,
            formality=formality,
            emotion=emotion,
            script=script
        )

    def _detect_regional(
        self, text_lower: str, words: set, has_devanagari: bool
    ) -> str:
        # Multi-word Punjabi markers
        if any(m in text_lower for m in self.PUNJABI_MARKERS):
            return "punjabi"
        # Multi-word Tamil markers
        if any(m in text_lower for m in self.TAMIL_MARKERS):
            return "tamil"
        # Multi-word Telugu markers
        if any(m in text_lower for m in self.TELUGU_MARKERS):
            return "telugu"

        # Hindi vs Hinglish vs English
        if has_devanagari:
            return "hindi"

        hindi_count = len(words & self.HINDI_WORDS)
        total_words = max(len(words), 1)
        hindi_ratio = hindi_count / total_words

        if hindi_ratio > 0.45:
            return "hindi"
        if hindi_ratio > 0.12:
            return "hinglish"
        return "english"

    def _detect_emotion(self, text_lower: str, words: set) -> str:
        for emotion, markers in self.EMOTION_MARKERS.items():
            # Check both word-level and substring for multi-word markers
            if (words & markers) or any(
                m in text_lower for m in markers if " " in m
            ):
                return emotion
        # Exclamation point = excitement
        if "!" in text_lower:
            return "excited"
        return "neutral"
