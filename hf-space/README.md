---
title: Elena Real Estate API
emoji: 🏠
colorFrom: indigo
colorTo: purple
sdk: docker
pinned: false
license: mit
short_description: Elena AI Real Estate backend - FastAPI server
---

# Elena Real Estate Backend API

FastAPI backend powering Elena, an AI real estate voice agent.

## Endpoints

- `GET /health` — Health check
- `GET /api/properties` — Property search
- `GET /api/market` — Market intelligence  
- `POST /api/agent/chat` — Chat with Elena
- `GET /api/leads` — Lead management
- `GET /api/knowledge` — Knowledge base articles

## Environment Variables

Set these in the HuggingFace Space **Settings → Variables and Secrets**:

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | Groq API key for LLM |
| `CORS_ORIGINS` | Your Vercel frontend URL |
| `ENV` | Set to `production` |
