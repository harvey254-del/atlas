'use client'

// ─── useRealtimeMatches ───────────────────────────────────────────────────────
// Subscribes to match updates for a user in real time.
// Dashboard uses this so match cards update without a page refresh.

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase/client'

export type MatchUpdate = {
  id: string
  status: string
  match_score: number
  composite_score: number
  explanation: string
  sub_problem_id: string
  problem_id: string
  invited_at: string | null
  responded_at: string | null
}

export function useRealtimeMatches(userId: string | null) {
  const [matches, setMatches] = useState<MatchUpdate[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch initial matches
  const fetchMatches = useCallback(async () => {
    if (!userId) return
    setLoading(true)

    const { data } = await supabase
      .from('candidate_matches')
      .select(`
        id, status, match_score, composite_score, explanation,
        sub_problem_id, problem_id, invited_at, responded_at,
        sub_problems(title, description),
        problems(title, domain, posted_by_org)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)

    setMatches((data as any[]) || [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return

    fetchMatches()

    // Subscribe to real-time changes on this user's matches
    const channel = supabase
      .channel(`matches:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'candidate_matches',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          // Re-fetch on any change — simpler than merging diffs
          fetchMatches()
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId, fetchMatches])

  const respondToMatch = useCallback(async (
    subProblemId: string,
    status: 'accepted' | 'declined'
  ) => {
    const res = await fetch(`/api/matches/${userId}/${subProblemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })

    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.error || 'Failed to respond to match')
    }

    // Real-time subscription will update the list automatically
  }, [userId])

  return { matches, loading, respondToMatch, refetch: fetchMatches }
}

// ─── useRealtimeNotifications ─────────────────────────────────────────────────

export function useRealtimeNotifications(userId: string | null) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!userId) return

    // Get initial unread count
    supabase
      .from('notifications')
      .select('id', { count: 'exact' })
      .eq('user_id', userId)
      .eq('read', false)
      .then(({ count }) => setCount(count || 0))

    // Subscribe to new notifications
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => setCount(c => c + 1)
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          supabase
            .from('notifications')
            .select('id', { count: 'exact' })
            .eq('user_id', userId)
            .eq('read', false)
            .then(({ count }) => setCount(count || 0))
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId])

  return count
}

// ─── useRealtimeProblemStatus ─────────────────────────────────────────────────
// On the problem detail page — shows decomposition progress live

export function useRealtimeProblemStatus(problemId: string | null) {
  const [status, setStatus] = useState<string | null>(null)
  const [subProblems, setSubProblems] = useState<any[]>([])

  useEffect(() => {
    if (!problemId) return

    const channel = supabase
      .channel(`problem:${problemId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'problems',
          filter: `id=eq.${problemId}`,
        },
        (payload) => setStatus(payload.new.status)
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'sub_problems',
          filter: `problem_id=eq.${problemId}`,
        },
        (payload) => setSubProblems(prev => [...prev, payload.new])
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [problemId])

  return { status, newSubProblems: subProblems }
}
