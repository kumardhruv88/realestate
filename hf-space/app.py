"""
Elena Real Estate API - HuggingFace Gradio Space Entry Point
Wraps FastAPI inside Gradio (free CPU Basic tier, no Docker needed).
"""
import os
import sys
import logging

# Ensure backend directory is on the path
sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
load_dotenv()

import gradio as gr
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("elena")

# ── Import all routers ────────────────────────────────────────────────────────
from routers import properties, agent, market, leads, knowledge, scraper
from services.knowledge_base import KnowledgeBaseService
from services.response_optimizer import ResponseOptimizer
from security.middleware import (
    SecurityHeadersMiddleware,
    RequestLoggingMiddleware,
    InputSanitizationMiddleware,
)

# ── Build FastAPI app ─────────────────────────────────────────────────────────
from fastapi import FastAPI

kb = KnowledgeBaseService()
optimizer = ResponseOptimizer()

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Elena backend on HuggingFace...")
    await kb.initialize()
    await optimizer.preload_city_cache(
        kb, ["Delhi NCR", "Mumbai", "Bangalore", "Pune", "Hyderabad"]
    )
    app.state.kb = kb
    app.state.optimizer = optimizer
    logger.info("Elena backend ready.")
    yield
    logger.info("Shutting down...")

fastapi_app = FastAPI(
    title="Elena Real Estate API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS – allow Vercel frontend + any HF origin
CORS_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://localhost:6453,https://*.vercel.app"
).split(",")

fastapi_app.add_middleware(SecurityHeadersMiddleware)
fastapi_app.add_middleware(RequestLoggingMiddleware)
fastapi_app.add_middleware(InputSanitizationMiddleware)
fastapi_app.add_middleware(GZipMiddleware, minimum_size=1000)
fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)

fastapi_app.include_router(properties.router, prefix="/api/properties", tags=["Properties"])
fastapi_app.include_router(agent.router,      prefix="/api/agent",      tags=["Voice Agent"])
fastapi_app.include_router(market.router,     prefix="/api/market",     tags=["Market"])
fastapi_app.include_router(leads.router,      prefix="/api/leads",      tags=["Leads"])
fastapi_app.include_router(knowledge.router,  prefix="/api/knowledge",  tags=["Knowledge"])
fastapi_app.include_router(scraper.router,    prefix="/api/scraper",    tags=["Scraper"])

@fastapi_app.get("/health")
async def health():
    return {"status": "healthy", "agent": "Elena", "version": "1.0.0"}

# ── Gradio UI (thin wrapper — required by HF Gradio SDK) ─────────────────────
with gr.Blocks(
    title="Elena Real Estate API",
    theme=gr.themes.Soft(primary_hue="indigo"),
) as demo:
    gr.Markdown(
        """
        # 🏠 Elena Real Estate AI — Backend API
        
        **FastAPI backend powering the Elena voice agent.**
        
        | Endpoint | Description |
        |----------|-------------|
        | `/health` | Health check |
        | `/api/properties` | Property search |
        | `/api/agent/chat` | Chat with Elena |
        | `/api/market` | Market intelligence |
        | `/api/leads` | Lead management |
        | `/api/knowledge` | Knowledge base |
        
        > API docs available at `/docs` (development mode only)
        """
    )

# ── Mount FastAPI into Gradio (Gradio is the outer server on port 7860) ───────
app = gr.mount_gradio_app(fastapi_app, demo, path="/ui")
