# Naina — India's AI Property Advisor

A premium B2C real estate platform powered by AI voice assistance. Built with editorial luxury design and multilingual support for the Indian market.

## Project Structure

```
realestate/
├── frontend/          # Next.js 16 App Router frontend
│   ├── app/
│   │   ├── components/    # All UI components
│   │   │   ├── home/     # Homepage sections
│   │   │   ├── layout/   # Navbar, Footer
│   │   │   └── ui/       # Primitive components
│   │   ├── lib/          # Types, mock data, utils
│   │   ├── properties/   # Property listings page
│   │   ├── property/     # Property detail [id]
│   │   ├── cities/       # City browser
│   │   ├── market/       # Market trends
│   │   └── agent/        # Naina voice agent
└── backend/          # FastAPI backend (Phase 2)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind v4 |
| Animations | Framer Motion |
| Icons | Lucide React |
| Voice | Google Gemini Live API |
| LLM | Groq (LLaMA 3.3 70b) |
| Knowledge Base | ChromaDB + sentence-transformers |
| Deployment | Vercel (frontend) + HF Spaces (backend) |

## Design System

**Colors:**
- `--bg-primary: #F2EDE6` — warm linen / main background
- `--bg-dark: #1A1A18` — near-black for dark sections
- `--text-accent: #B5481A` — rust/terracotta for CTAs and italic highlights

**Typography:**
- Headings: Playfair Display (serif, bold)
- Body: Inter (sans-serif)
- Labels: Inter 500, 0.12em letter-spacing, uppercase

## Getting Started

### Frontend (Phase 1)

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Backend (Phase 2 — TBD)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

## Homepage Sections

| § | Section | Description |
|---|---------|-------------|
| 01 | HERO | Full-viewport with animated voice orb |
| 02 | STATS | 12,000+ Properties · 28 Cities · ₹200Cr+ |
| 03 | TICKER | Auto-scrolling property category tags |
| 04 | FEATURED | Curated property grid |
| 05 | NAINA INTRO | Dark section introducing the AI advisor |
| 06 | HOW IT WORKS | 4-step process grid |
| 07 | CITIES | Photo grid of 8 major cities |
| 08 | MARKET SNAPSHOT | Real-time price trends and data |
| 09 | TESTIMONIALS | Animated quote carousel |
| 10 | CTA | Lead capture form |

---

*Powered by AI. Built for India.*
