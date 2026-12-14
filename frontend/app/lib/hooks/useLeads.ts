"use client"
import { useState, useEffect, useCallback } from "react"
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
