"use client"
import { useState, useEffect, useCallback, useRef } from "react"
import { Property, LeadInfo, Message } from "../types"
import { NainaWebSocket, VoiceState } from "../websocket"
import { api } from "../api"

export interface AgentState {
  messages: Message[]
  voiceState: VoiceState
  intentScore: number
  preferences: Record<string, any>
  properties: any[]
  isConnected: boolean
  error: string | null
}

export function useNainaAgent() {
  const wsRef = useRef<NainaWebSocket | null>(null)
  const currentMsgRef = useRef<string>("")
  
  const [state, setState] = useState<AgentState>({
    messages: [],
    voiceState: "idle",
    intentScore: 0,
    preferences: {},
    properties: [],
    isConnected: false,
    error: null
  })
  
  const addMessage = useCallback(
    (role: "user" | "naina", content: string) => {
      const msg: Message = {
        id: `${Date.now()}_${Math.random()}`,
        role,
        content,
        timestamp: new Date()
      }
      setState(prev => ({
        ...prev,
        messages: [...prev.messages, msg]
      }))
      return msg.id
    }, []
  )
  
  const updateLastNainaMessage = useCallback(
    (content: string) => {
      setState(prev => {
        const msgs = [...prev.messages]
        const lastNaina = [...msgs]
          .reverse()
          .find(m => m.role === "naina")
        if (lastNaina) {
          lastNaina.content = content
          lastNaina.isStreaming = true
        }
        return { ...prev, messages: msgs }
      })
    }, []
  )
  
  const finalizeLastMessage = useCallback(() => {
    setState(prev => {
      const msgs = prev.messages.map(m => ({
        ...m, 
        isStreaming: false
      }))
      return { ...prev, messages: msgs }
    })
    currentMsgRef.current = ""
  }, [])
  
  useEffect(() => {
    const ws = new NainaWebSocket()
    wsRef.current = ws
    
    ws.connect({
      onFiller: (text) => {
        currentMsgRef.current = text
        addMessage("naina", text)
        setState(prev => ({ 
          ...prev, voiceState: "speaking" 
        }))
      },
      
      onToken: (token) => {
        currentMsgRef.current += token
        updateLastNainaMessage(currentMsgRef.current)
      },
      
      onProperties: (props) => {
        setState(prev => ({ ...prev, properties: props }))
        
        // Auto-create lead if property found + score high
        if (props.length > 0) {
          const prop = props[0]
          api.leads.create({
            property_id: prop.id,
            property_name: prop.title,
            user_name: "Naina User",
            user_phone: "pending",
            city: prop.city,
            budget: prop.price,
            intent_score: state.intentScore,
            session_id: "session",
            broker_name: prop.broker?.name,
            broker_phone: prop.broker?.phone
          }).catch(console.error)
        }
      },
      
      onScore: (score, prefs) => {
        setState(prev => ({
          ...prev,
          intentScore: score,
          preferences: prefs
        }))
      },
      
      onDone: () => {
        finalizeLastMessage()
        setState(prev => ({ 
          ...prev, voiceState: "idle" 
        }))
      },
      
      onError: (msg) => {
        setState(prev => ({ ...prev, error: msg }))
      },
      
      onStateChange: (connectionState) => {
        setState(prev => ({
          ...prev,
          isConnected: connectionState === "connected",
          error: connectionState === "disconnected"
            ? "Reconnecting..." : null
        }))
      }
    })
    
    return () => ws.disconnect()
  }, [])
  
  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return
    
    addMessage("user", text)
    setState(prev => ({ ...prev, voiceState: "processing" }))
    wsRef.current?.send(text)
  }, [addMessage])
  
  return { state, sendMessage }
}
