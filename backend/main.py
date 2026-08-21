from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
import logging
import os
from dotenv import load_dotenv

load_dotenv()

from routers import properties, agent, market, leads, knowledge, scraper
from services.knowledge_base import KnowledgeBaseService
from services.response_optimizer import ResponseOptimizer
from security.middleware import (
    SecurityHeadersMiddleware,
    RequestLoggingMiddleware, 
    InputSanitizationMiddleware
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("naina")

kb = KnowledgeBaseService()
optimizer = ResponseOptimizer()

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Naina backend...")
    
    await kb.initialize()
    await optimizer.preload_city_cache(
        kb, ["Delhi NCR", "Mumbai", "Bangalore", 
             "Pune", "Hyderabad"]
    )
    
    app.state.kb = kb
    app.state.optimizer = optimizer
    
    logger.info("Naina backend ready.")
    yield
    
    logger.info("Shutting down...")

app = FastAPI(
    title="Naina Real Estate API",
    version="1.0.0",
    docs_url="/api/docs" if os.getenv("ENV") != "production" else None,
    redoc_url=None,
    lifespan=lifespan
)

# Middleware order matters — outermost runs first
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(InputSanitizationMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:6453"
    ).split(","),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"]
)

app.include_router(
    properties.router, prefix="/api/properties",
    tags=["Properties"]
)
app.include_router(
    agent.router, prefix="/api/agent",
    tags=["Voice Agent"]
)
app.include_router(
    market.router, prefix="/api/market",
    tags=["Market Intelligence"]
)
app.include_router(
    leads.router, prefix="/api/leads",
    tags=["Lead Management"]
)
app.include_router(
    knowledge.router, prefix="/api/knowledge",
    tags=["Knowledge Base"]
)
app.include_router(
    scraper.router, prefix="/api/scraper",
    tags=["Scraper"]
)

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "properties": kb.collection.count() if kb.collection else 0,
        "version": "1.0.0"
    }
