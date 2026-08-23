"use client"
import { useState, useEffect, useCallback } from "react"
import { Lead } from "../types"
import { api } from "../api"

export function useLeads() {
  const [leads, setLeads] = useState<any[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  
  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const [leadsData, summaryData] = await Promise.all([
        api.leads.getAll(),
        api.leads.getSummary()
      ])
      setLeads(leadsData.leads)
      setSummary(summaryData)
    } catch (e) {
      console.error("[useLeads]", e)
    } finally {
      setLoading(false)
    }
  }, [])
  
  useEffect(() => {
    fetchLeads()
    // Poll every 30s for real-time updates
    const interval = setInterval(fetchLeads, 30000)
    return () => clearInterval(interval)
  }, [fetchLeads])

  useEffect(() => {
    const handleLeadUpdate = (event: CustomEvent) => {
      const { sessionId, leadStatus, propertyId, brokerPhone, timestamp } = event.detail;
      console.log('[LEADS PAGE] Received lead update:', event.detail);

      setLeads(prev => {
        // Backend returns `session_id` usually, check both id and session_id
        const existingIndex = prev.findIndex(l => l.session_id === sessionId || l.id === sessionId);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            status: leadStatus,
            property_id: propertyId,
            broker_phone: brokerPhone || updated[existingIndex].broker_phone,
            updated_at: timestamp,
          };
          return updated;
        }
        // New lead
        return [...prev, {
          id: sessionId,
          session_id: sessionId,
          status: leadStatus,
          property_id: propertyId,
          broker_phone: brokerPhone,
          created_at: timestamp,
          updated_at: timestamp,
        }];
      });
    };

    window.addEventListener('naina:lead_update', handleLeadUpdate as EventListener);
    return () => window.removeEventListener('naina:lead_update', handleLeadUpdate as EventListener);
  }, []);
  
  const updateLeadStatus = useCallback(
    async (leadId: string, status: string, notes?: string) => {
      try {
        await api.leads.update(leadId, { status, notes })
        await fetchLeads()
      } catch (e) {
        console.error("[useLeads] update:", e)
      }
    }, [fetchLeads]
  )
  
  const bookAppointment = useCallback(
    async (booking: Record<string, any>) => {
      const result = await api.leads.bookAppointment(booking)
      await fetchLeads()
      return result
    }, [fetchLeads]
  )
  
  return { 
    leads, summary, loading, 
    updateLeadStatus, bookAppointment, 
    refresh: fetchLeads 
  }
}
