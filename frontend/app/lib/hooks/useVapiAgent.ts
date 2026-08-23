import { useState, useEffect, useRef } from "react";
import Vapi from "@vapi-ai/web";
import { Message } from "../types";

export function useVapiAgent(properties: any[] = []) {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const vapiRef = useRef<any>(null);

  useEffect(() => {
    // Only initialize if we have a key
    const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
    if (!publicKey) return;

    const vapi = new Vapi(publicKey);
    vapiRef.current = vapi;

    vapi.on("call-start", () => {
      setIsConnected(true);
      console.log("[Vapi] Call started");
    });

    vapi.on("call-end", () => {
      setIsConnected(false);
      setIsSpeaking(false);
      console.log("[Vapi] Call ended");
    });

    vapi.on("speech-start", () => {
      setIsSpeaking(true);
    });

    vapi.on("speech-end", () => {
      setIsSpeaking(false);
    });

    vapi.on("message", (message: any) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        setMessages((prev) => [...prev, {
          id: Math.random().toString(36).substring(7),
          role: message.role === 'user' ? 'user' : 'elena',
          content: message.transcript,
          timestamp: new Date()
        }]);
      }
    });

    vapi.on("error", (e: any) => {
      console.error("[Vapi] Error:", e);
      setIsConnected(false);
    });

    return () => {
      vapi.stop();
      vapi.removeAllListeners();
    };
  }, []);

  const connect = async () => {
    const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
    if (!publicKey) {
      alert("Please add NEXT_PUBLIC_VAPI_PUBLIC_KEY to your .env.local file first.");
      return;
    }

    try {
      await vapiRef.current?.start({
        name: "Elena",
        firstMessage: "Namaste! Main Elena. Aapko kis tarah ki property dekhni hai aaj?",
        model: {
          provider: "openai",
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: `You are Elena, a highly experienced luxury real estate agent in India. You speak in a very warm, conversational, and natural Indian accent. You must understand and speak Hinglish (a mix of Hindi and English) fluently. Keep responses concise (1-2 sentences max). Be extremely helpful, casual, polite, and highly intelligent.

Here are the properties currently available for the user:
${JSON.stringify(properties.map(p => ({ title: p.title, price: p.priceLabel, bhk: p.bhk, city: p.city, description: p.description })).slice(0, 10))}

Use this data to accurately answer their questions.`
            }
          ]
        },
        voice: {
          provider: "11labs",
          voiceId: "pFZP5JQG7iQjIQuC4Bku" // Aaditi - Indian Female voice
        }
      });
    } catch (err) {
      console.error("Failed to start Vapi:", err);
    }
  };

  const disconnect = () => {
    vapiRef.current?.stop();
    setIsConnected(false);
  };

  return {
    isConnected,
    isSpeaking,
    messages,
    connect,
    disconnect
  };
}
