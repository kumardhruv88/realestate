<div align="center">
  <img src="https://via.placeholder.com/1200x300/F2EDE6/B5481A?text=Elena+-+AI+Property+Advisor" alt="Elena Banner" />
  
  <h1>Elena â€” India's AI Property Advisor</h1>
  <p><b>A premium B2C real estate platform powered by state-of-the-art Multimodal AI voice assistance.</b></p>
  <p><i>Built with editorial luxury design, fluid animations, and real-time backend synchronization for the Indian market.</i></p>
</div>

---

## ðŸš€ Overview
Elena redefines the property search experience by integrating a native, real-time voice AI assistant directly into a high-end editorial UI. Instead of clicking through endless filters, users simply talk to Elena in **English, Hindi, or Hinglish**. She searches the database, presents properties visually in the chat, answers semantic queries about the real estate market, and can seamlessly book site visits.

---

## ðŸ—ï¸ System Architecture & Workflow

### 1. High-Level Architecture
Elena operates on a decoupled architecture where a React-based frontend orchestrates the native WebSocket connection to Google's Gemini Multimodal Live API, while falling back to a Python FastAPI backend for secure data retrieval and RAG (Retrieval-Augmented Generation).

```mermaid
graph TD
    subgraph Client [Frontend - Next.js 16]
        UI[Luxury UI & Framer Motion]
        AgentUI[Conversation Panel & Voice Orb]
        VoiceHook[useGeminiLive WebSocket Hook]
    end

    subgraph Backend [Backend - FastAPI]
        API[REST API Routers]
        RAG[Knowledge Base Engine]
        DB[(ChromaDB Vector Store)]
        Mock[(Mock Real Estate Data)]
    end

    subgraph AI_Providers [AI Cloud Providers]
        Gemini[Google Gemini 2.0 Flash\nMultimodal Live API]
        Groq[Groq LLaMA 3.3 70B\nFast Inference]
    end

    UI <--> AgentUI
    AgentUI <--> VoiceHook
    
    %% AI connections
    VoiceHook <==>|Raw PCM Audio + Tool Calls| Gemini
    API <-->|Text Generation / Semantic Routing| Groq
    
    %% Backend connections
    VoiceHook <-->|Property Search & Lead Sync| API
    API <--> RAG
    RAG <--> DB
    API <--> Mock

    classDef frontend fill:#f2ede6,stroke:#b5481a,stroke-width:2px,color:#1a1a18
    classDef backend fill:#1a1a18,stroke:#b5481a,stroke-width:2px,color:#f2ede6
    classDef ai fill:#b5481a,stroke:#1a1a18,stroke-width:2px,color:#f2ede6
    
    class Client,UI,AgentUI,VoiceHook frontend
    class Backend,API,RAG,DB,Mock backend
    class AI_Providers,Gemini,Groq ai
```

---

### 2. Real-Time Multimodal Voice Pipeline
Unlike traditional chatbots that rely on slow Text-to-Speech (TTS) and Speech-to-Text (STT) pipelines, Elena uses **Native Audio Streaming**. Raw audio chunks are sent directly to the model, and the model responds with raw audio chunks, achieving ultra-low latency.

```mermaid
sequenceDiagram
    participant User
    participant Browser as Client (Web Audio API)
    participant Gemini as Gemini 2.0 Flash (WebSocket)
    participant Server as FastAPI Backend

    User->>Browser: Speaks ("Mujhe 3BHK dikhao Gurgaon mein")
    Browser->>Gemini: Streams raw PCM16 Audio Chunks (Base64)
    
    Note over Gemini: Natively processes audio, understands intent, transcribes text.
    Gemini-->>Browser: Yields input transcription (Hinglish)
    Gemini->>Browser: Initiates Tool Call `search_properties(city="Gurgaon", bhk=3)`
    
    Browser->>Server: POST /api/agent/search
    Server-->>Browser: Returns property JSON data
    
    Browser->>Gemini: Sends Tool Response (Property Context)
    Browser->>Browser: Injects Property Carousel into Chat UI
    
    Note over Gemini: Synthesizes response natively based on Tool Response
    Gemini->>Browser: Streams raw PCM16 Audio Response
    Browser-->>User: Plays Elena's voice ("Ye rahe kuch 3BHK options...")
```

---

### 3. Dynamic UI Behavior & State Synchronization
The chat interface is fully dynamic. The AI acts as an orchestrator for the UI itself.

- **Multimodal UI Injection**: When Gemini triggers a tool call (e.g., `search_properties` or `show_booking_form`), the frontend immediately catches this and renders rich React components (like a `PropertyCarousel` or `AppointmentFlow`) directly into the chat transcript as "messages".
- **Cross-Component Reactivity**: When an appointment is booked inside the chat panel, a custom DOM event (`elena:lead_update`) is dispatched. The Leads Dashboard listens to this event and instantaneously updates its UI without a page refresh.
- **State Overrides**: The frontend maintains an authoritative JSON state of the user's current city, budget, and selected properties.

```mermaid
stateDiagram-v2
    [*] --> Listening
    
    Listening --> Thinking : User speaks (VAD threshold crossed)
    Thinking --> ToolExecution : Intent requires data (Search/Book)
    Thinking --> Speaking : Direct conversational response
    
    ToolExecution --> UI_Update : Inject custom React component
    UI_Update --> Speaking : Send data to AI to verbalize
    
    Speaking --> Listening : AI finishes audio playback
```

---

## âœ¨ Core Features

* ðŸŽ™ï¸ **Voice-First Navigation:** Use natural Hinglish to search, filter, and compare properties. 
* âš¡ **Ultra-Low Latency:** Powered by Google's Gemini 2.0 Flash Multimodal Live API, avoiding TTS/STT roundtrip lag.
* ðŸŽ¨ **Editorial Luxury Design:** A sleek, warm, and highly animated interface inspired by luxury magazines, featuring Framer Motion micro-interactions.
* ðŸ“Š **Real-Time Dashboard:** Leads and appointments booked by the AI instantly synchronize with the broker dashboard.
* ðŸ§  **Semantic Knowledge Base:** Integrated with ChromaDB, allowing the agent to answer deep market questions (e.g. "What is the RERA carpet area rule?").

---

## ðŸ› ï¸ Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend Framework** | Next.js 16 (App Router) | Core React framework and routing |
| **Styling** | Tailwind CSS v4 | Utility-first styling with custom theme tokens |
| **Animations** | Framer Motion | Smooth layout transitions and micro-animations |
| **Voice AI** | Gemini 2.0 Flash | Native multimodal bidirectional WebSocket streaming |
| **Backend API** | FastAPI (Python) | High-performance async REST API |
| **Fast LLM** | Groq (LLaMA 3.3 70b) | Lightning-fast text generation for non-voice tasks |
| **Vector Database** | ChromaDB | Local vector store for RAG / Knowledge Base |
| **Embeddings** | sentence-transformers | Generating semantic vectors for documents |

---

## ðŸ“‚ Project Structure

```text
realestate/
â”œâ”€â”€ frontend/                     # Next.js Application
â”‚   â”œâ”€â”€ app/
â”‚   â”‚   â”œâ”€â”€ agent/                # Main Voice Assistant UI
â”‚   â”‚   â”œâ”€â”€ components/           
â”‚   â”‚   â”‚   â”œâ”€â”€ agent/            # Chat Bubbles, Carousels, Appointment UI
â”‚   â”‚   â”‚   â”œâ”€â”€ home/             # Landing page sections
â”‚   â”‚   â”‚   â”œâ”€â”€ layout/           # Navbar, Footer
â”‚   â”‚   â”‚   â””â”€â”€ ui/               # Primitive reusable components
â”‚   â”‚   â””â”€â”€ lib/
â”‚   â”‚       â”œâ”€â”€ hooks/            # useGeminiLive.ts (Core WebSockets), useLeads.ts
â”‚   â”‚       â””â”€â”€ ...               # Types, utils, mock data
â”‚   â””â”€â”€ public/                   # Static assets
â”‚
â””â”€â”€ backend/                      # Python FastAPI Application
    â”œâ”€â”€ main.py                   # Server entrypoint and API routes
    â”œâ”€â”€ data/
    â”‚   â”œâ”€â”€ chroma/               # ChromaDB persistence directory
    â”‚   â””â”€â”€ conversation/         # Predefined intents and agent personas
    â””â”€â”€ requirements.txt          # Python dependencies
```

---

## ðŸ’» Getting Started

### 1. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### 2. Backend Setup (Phase 2 API)

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8001
```

### 3. Environment Variables

**Frontend (`frontend/.env.local`):**
```env
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_API_URL=http://localhost:8001
```

**Backend (`backend/.env`):**
```env
GROQ_API_KEY=your_groq_api_key
```

---
<div align="center">
  <i>Powered by AI. Built for India.</i>
</div>
