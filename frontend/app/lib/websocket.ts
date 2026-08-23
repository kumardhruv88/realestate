const WS_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8001"
).replace(/^http/, "ws")

export type VoiceState = 
  "idle" | "listening" | "speaking" | "processing"

export type WsMessage = 
  | { type: "filler"; content: string }
  | { type: "token"; content: string }
  | { type: "properties"; data: any[] }
  | { type: "intent_score"; score: number; preferences: any }
  | { type: "done" }
  | { type: "error"; message: string }

export class NainaWebSocket {
  private ws: WebSocket | null = null
  private sessionId: string
  private reconnectAttempts = 0
  private maxReconnects = 3
  private reconnectDelay = 1000
  private callbacks: {
    onFiller?: (text: string) => void
    onToken?: (token: string) => void
    onProperties?: (props: any[]) => void
    onScore?: (score: number, prefs: any) => void
    onDone?: () => void
    onError?: (msg: string) => void
    onStateChange?: (state: "connected"|"disconnected") => void
  } = {}
  
  constructor() {
    this.sessionId = this._generateId()
  }
  
  private _generateId(): string {
    return `session_${Date.now()}_${
      Math.random().toString(36).slice(2)
    }`
  }
  
  connect(callbacks: typeof this.callbacks) {
    this.callbacks = callbacks
    this._connect()
  }
  
  private _connect() {
    // Simulate connection for the UI state since we use HTTP streaming
    setTimeout(() => {
      this.callbacks.onStateChange?.("connected")
    }, 100)
  }
  
  private _attemptReconnect() {
    // No-op for SSE
  }
  
  async send(message: string) {
    if (!message) return;
    try {
      const response = await fetch(`${WS_BASE.replace('ws', 'http')}/api/agent/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, session_id: this.sessionId })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Keep the last incomplete line in the buffer
        buffer = lines.pop() || "";
        
        for (const line of lines) {
          if (line.trim().startsWith('data:')) {
            const dataStr = line.slice(5).trim();
            if (!dataStr) continue;
            try {
              const msg: WsMessage = JSON.parse(dataStr);
              switch (msg.type) {
                case "filler":
                  this.callbacks.onFiller?.(msg.content);
                  break;
                case "token":
                  this.callbacks.onToken?.(msg.content);
                  break;
                case "properties":
                  this.callbacks.onProperties?.(msg.data);
                  break;
                case "intent_score":
                  this.callbacks.onScore?.(msg.score, msg.preferences);
                  break;
                case "done":
                  this.callbacks.onDone?.();
                  break;
                case "error":
                  this.callbacks.onError?.(msg.message);
                  break;
              }
            } catch (e) {
              console.error("[NainaWS] Parse error:", e);
            }
          }
        }
      }
    } catch (e) {
      console.error("[NainaWS] Send failed:", e);
      this.callbacks.onError?.("Failed to communicate with Naina.");
    }
  }
  
  disconnect() {
    this.callbacks.onStateChange?.("disconnected")
  }
}
