---
title: Elena Real Estate API
emoji: 🏠
colorFrom: indigo
colorTo: purple
sdk: gradio
sdk_version: "5.0.0"
app_file: app.py
pinned: false
license: mit
short_description: Elena AI Real Estate backend - FastAPI + Gradio
---

# Elena Real Estate Backend API

FastAPI backend powering Elena, an AI real estate voice agent. Deployed using Gradio SDK (free CPU Basic tier).

## Setup

Set these in Space **Settings → Variables and Secrets**:

| Variable | Value |
|----------|-------|
| `GROQ_API_KEY` | Your Groq API key |
| `CORS_ORIGINS` | Your Vercel frontend URL |
| `ENV` | `production` |
