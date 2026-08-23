"""
Knowledge Base Service â€” ChromaDB vector store for 18+ expert articles.
Handles initialization, ingestion, and semantic retrieval.
"""

import os
from pathlib import Path
from typing import Optional
import json

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./data/chroma")
COLLECTION_NAME = os.getenv("CHROMA_COLLECTION_KNOWLEDGE", "elena_knowledge")


SEED_ARTICLES = [
    {"id": "ka-001", "category": "buying-guide", "title": "First Home Buyer's Complete Checklist", "content": "Everything you need to know before signing your first property agreement â€” from budget planning to possession handover. Start by setting a clear budget including stamp duty (5â€“8%), registration (1%), and GST on under-construction properties (5% without ITC). Get pre-approved for a home loan to understand your actual purchasing power. Always verify RERA registration before any payment."},
    {"id": "ka-002", "category": "buying-guide", "title": "Ready to Move vs Under Construction", "content": "Ready-to-move: no GST, immediate possession, known quality. Under construction: lower price, longer wait, builder risk. For end-use: prefer RTM. For investment: UC gives 15â€“25% appreciation potential by possession."},
    {"id": "ka-004", "category": "legal-rera", "title": "RERA India: Your Rights as a Homebuyer", "content": "RERA 2016 guarantees: builder must register project, carpet area disclosure is mandatory, possession delay attracts 10.75% interest penalty, 5-year structural defect liability post-possession. Check MahaRERA, UP-RERA, K-RERA for state-specific portals."},
    {"id": "ka-007", "category": "home-loans", "title": "Home Loan Eligibility: What Banks Check", "content": "Banks check: CIBIL score (min 750 recommended), income (EMI should be max 40% of net monthly), job stability (min 2 years for salaried), property legality, and existing EMIs. Improve: clear existing loans, increase income documentation, add co-applicant."},
    {"id": "ka-010", "category": "nri-buying", "title": "Can NRIs Buy Property in India? Complete 2024 Guide", "content": "FEMA allows NRIs to buy residential and commercial properties freely. Prohibited: agricultural land, plantation, farmhouses without RBI approval. Funding: NRE, NRO, FCNR accounts. TDS: buyer deducts 20% LTCG or 30% STCG on NRI seller. Repatriation: up to USD 1M/year from NRE account."},
    {"id": "ka-013", "category": "glossary", "title": "Real Estate Glossary: 80 Terms Every Buyer Must Know", "content": "Carpet area: actual usable floor area inside walls. Built-up: carpet + wall thickness. Super built-up: built-up + common areas. FSI/FAR: floor space index â€” ratio of building floor area to plot area. OC: occupancy certificate from municipal authority, mandatory for possession. EC: encumbrance certificate proving no dues on property."},
    {"id": "ka-014", "category": "glossary", "title": "Carpet Area vs Built-up vs Super Built-up", "content": "Carpet area is what you actually live in. RERA mandates pricing on carpet area. Built-up adds wall thickness (5â€“10% more). Super built-up adds common areas (staircases, lobbies, 25â€“40% loading). A 1000 sqft super built-up is often only 650â€“750 sqft carpet."},
    {"id": "ka-015", "category": "city-guides", "title": "Delhi NCR Property Investment Guide 2024", "content": "Best micro-markets: Sector 150 Noida (18.2% YoY), Golf Course Ext Road (14.5%), Dwarka Expressway (12.1%). Budget range: 2BHK starts â‚¹45L (Noida) to â‚¹1.5Cr (Gurgaon). Metro Phase 4 connectivity boosting peripheral areas. IT/office demand in Cyber City and Noida Expressway driving residential."},
]


class KnowledgeBaseService:
    """Vector knowledge base for article retrieval."""

    def __init__(self):
        self.client = None
        self.collection = None
        self._properties = {}
        self._load_properties()

    def _load_properties(self):
        base_dir = Path(__file__).parent.parent / "data"
        
        # 1. Load Mock Data
        try:
            mock_path = base_dir / "properties" / "delhi_ncr.json"
            if mock_path.exists():
                data = json.loads(mock_path.read_text())
                for p in data:
                    p["source"] = "mock"
                    p["is_real_listing"] = False
                    self._properties[p["id"]] = p
        except Exception as e:
            print(f"Error loading mock properties: {e}")

        # 2. Load Real Data
        try:
            real_path = base_dir / "real" / "normalized" / "properties.json"
            if real_path.exists():
                real_data = json.loads(real_path.read_text())
                for p in real_data:
                    self._properties[p["id"]] = p
        except Exception as e:
            print(f"Error loading real properties: {e}")

    def get_property(self, property_id: str) -> Optional[dict]:
        return self._properties.get(property_id)

    def search_properties(
        self,
        city: Optional[str] = None,
        locality: Optional[str] = None,
        bhk: Optional[int] = None,
        property_type: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        listing_type: Optional[str] = None,
        source: Optional[str] = None
    ) -> list[dict]:
        results = []
        for p in self._properties.values():
            # City (case insensitive)
            if city and city.lower() not in str(p.get("city", "")).lower():
                continue
                
            # Locality
            if locality and locality.lower() not in str(p.get("locality", "")).lower() and locality.lower() not in str(p.get("location", "")).lower():
                continue
                
            # BHK
            if bhk is not None:
                p_bhk = p.get("bhk") or p.get("bedrooms")
                if p_bhk != bhk:
                    continue
                    
            # Property Type
            if property_type and property_type.lower() not in str(p.get("property_type", "")).lower() and property_type.lower() not in str(p.get("type", "")).lower():
                continue
                
            # Min/Max Price
            p_price = p.get("price")
            if min_price is not None and (p_price is None or p_price < min_price):
                continue
            if max_price is not None and (p_price is None or p_price > max_price):
                continue
                
            # Source
            if source:
                p_source = p.get("source", "mock").lower()
                if source.lower() == "real" and p_source == "mock":
                    continue
                elif source.lower() == "mock" and p_source != "mock":
                    continue
                elif source.lower() not in ["all", "real", "mock"] and source.lower() != p_source:
                    continue
                    
            results.append(p)
            
        return results

    async def initialize(self):
        """Initialize ChromaDB and seed articles."""
        try:
            import chromadb
            from chromadb.config import Settings
            self.client = chromadb.PersistentClient(
                path=CHROMA_PERSIST_DIR,
                settings=Settings(anonymized_telemetry=False),
            )
            self.collection = self.client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},
            )
            # Seed if empty
            if self.collection.count() == 0:
                await self._seed()
        except ImportError:
            print("  âš  chromadb not installed â€” knowledge base running in stub mode")
            self.collection = None

    async def _seed(self):
        """Ingest seed articles into ChromaDB."""
        if not self.collection:
            return
        for article in SEED_ARTICLES:
            self.collection.add(
                ids=[article["id"]],
                documents=[article["content"]],
                metadatas=[{"category": article["category"], "title": article["title"]}],
            )
        print(f"  âœ“ Seeded {len(SEED_ARTICLES)} knowledge articles into ChromaDB")

    async def search(self, query: str, category: Optional[str] = None, n: int = 5) -> list[dict]:
        """Semantic search for relevant articles."""
        if not self.collection:
            return self._stub_search(query)
        where = {"category": category} if category else None
        results = self.collection.query(
            query_texts=[query],
            n_results=min(n, self.collection.count()),
            where=where,
        )
        articles = []
        for i, doc_id in enumerate(results["ids"][0]):
            articles.append({
                "id": doc_id,
                "title": results["metadatas"][0][i]["title"],
                "category": results["metadatas"][0][i]["category"],
                "excerpt": results["documents"][0][i][:300] + "...",
                "distance": results["distances"][0][i],
            })
        return articles

    def _stub_search(self, query: str) -> list[dict]:
        """Return matching stub articles when ChromaDB is unavailable."""
        q = query.lower()
        results = []
        for a in SEED_ARTICLES:
            if any(word in a["content"].lower() for word in q.split()):
                results.append({
                    "id": a["id"],
                    "title": a["title"],
                    "category": a["category"],
                    "excerpt": a["content"][:200] + "...",
                    "distance": 0.5,
                })
        return results[:5]
