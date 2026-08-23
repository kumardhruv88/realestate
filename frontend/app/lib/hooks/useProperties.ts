"use client"
import { useState, useEffect, useCallback } from "react"
import { Property } from "../types"
import { api } from "../api"

export interface FilterState {
  source: string
  city: string
  type: string
  budget: string
  status: string
  sort: string
  query: string
  page: number
}

const DEFAULT_FILTERS: FilterState = {
  source: "All", city: "All Cities", type: "All", budget: "Any", 
  status: "", sort: "", query: "", page: 1
}

const BUDGET_MAP: Record<string, {max?: number, min?: number}> = {
  "Under ₹30L": { max: 3000000 },
  "₹30–60L": { min: 3000000, max: 6000000 },
  "₹60L–1Cr": { min: 6000000, max: 10000000 },
  "₹1–2Cr": { min: 10000000, max: 20000000 },
  "₹2Cr+": { min: 20000000 }
}

export function useProperties(initialFilters = DEFAULT_FILTERS) {
  const [filters, setFilters] = useState(initialFilters)
  const [properties, setProperties] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const fetchProperties = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      const params: Record<string, any> = {
        limit: 12,
        offset: (filters.page - 1) * 12
      }
      
      if (filters.source && filters.source !== "All") params.source = filters.source.toLowerCase()
      if (filters.city && filters.city !== "All Cities") params.city = filters.city
      if (filters.type && filters.type !== "All") params.type = filters.type
      if (filters.status) params.status = filters.status
      if (filters.query) params.query = filters.query
      
      const budgetRange = BUDGET_MAP[filters.budget]
      if (budgetRange?.max) params.max_price = budgetRange.max
      if (budgetRange?.min) params.min_price = budgetRange.min
      
      const data = await api.properties.search(params)
      setProperties(data.properties)
      setTotal(data.total)
    } catch (e: any) {
      setError(e.message)
      console.error("[useProperties]", e)
    } finally {
      setLoading(false)
    }
  }, [filters])
  
  useEffect(() => {
    fetchProperties()
  }, [fetchProperties])
  
  const updateFilter = useCallback(
    (key: keyof FilterState, value: string | number) => {
      setFilters(prev => ({
        ...prev,
        [key]: value,
        page: key !== "page" ? 1 : value as number
      }))
    }, []
  )
  
  return { properties, total, loading, error, 
           filters, updateFilter }
}
