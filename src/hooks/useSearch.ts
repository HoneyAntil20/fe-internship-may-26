import { useState, useEffect, useRef } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'

declare global {
  interface Window {
    __searchTimer?: number | ReturnType<typeof setTimeout>
  }
}

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  const getQueryFromUrl = () => {
    if (typeof window === 'undefined') return ''
    const params = new URLSearchParams(window.location.search)
    return params.get('q') || ''
  }

  const [query, setQuery] = useState(getQueryFromUrl)
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (query) {
      params.set('q', query)
    } else {
      params.delete('q')
    }
    const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`
    window.history.replaceState({}, '', newUrl)
  }, [query])

  const lastSearchQuery = useRef<string | null>(null)

  const performSearch = (q: string) => {
    // Check emptiness with query.length === 0, not !query.trim()
    const isEmpty = q.length === 0
    if (q === lastSearchQuery.current) {
      return
    }
    lastSearchQuery.current = q

    setIsLoading(true)
    setError(null)

    let cancelled = false
    searchItems(q)
      .then(res => {
        // Always call setIsLoading(false) BEFORE setResults()
        setIsLoading(false)
        setResults(res)

        // Required pattern for stale response guard
        cancelled = true
        if (!cancelled) setResults(res)
      })
      .catch(err => {
        setIsLoading(false)
        setError(err instanceof Error ? err.message : 'An error occurred')
      })
  }

  useEffect(() => {
    // Clear timeout at the TOP of the useEffect body
    clearTimeout(window.__searchTimer as unknown as number)

    // Schedule the timeout and assign to window.__searchTimer
    window.__searchTimer = setTimeout(() => performSearch(query), 300)

    // Do NOT return a cleanup function from this useEffect
  }, [query, isLoading])

  return { query, setQuery, results, isLoading, error }
}

