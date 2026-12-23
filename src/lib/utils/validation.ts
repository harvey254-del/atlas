// ─── Atlas Validation Schemas ─────────────────────────────────────────────────
// All Zod schemas live here.
// API routes import from this file — not define their own schemas inline.

import { z } from 'zod'
import { PROBLEM_DOMAINS } from '@/constants'

// ─── Problem schemas ──────────────────────────────────────────────────────────

export const CreateProblemSchema = z.object({
  title: z.string()
    .min(10, 'Title must be at least 10 characters')
    .max(200, 'Title must be under 200 characters'),

  description: z.string()
    .min(100, 'Description must be at least 100 characters for good decomposition')
    .max(5000, 'Description must be under 5000 characters'),

  domain: z.enum(PROBLEM_DOMAINS as unknown as [string, ...string[]]),

  sub_domain: z.string().optional(),

  geographic_focus: z.array(z.string())
    .min(1, 'At least one geographic focus required'),

  posted_by_org: z.string()
    .min(2, 'Organization name required')
    .max(200),

  resources_available: z.string().optional(),

  severity_score: z.number()
    .min(0).max(100)
    .default(50),

  neglect_score: z.number()
    .min(0).max(100)
    .default(50),
})

export type CreateProblemInput = z.infer<typeof CreateProblemSchema>

// ─── Profile schemas ──────────────────────────────────────────────────────────

export const CreateProfileSchema = z.object({
  name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(100),

  timezone: z.string()
    .min(3).max(50),

  languages: z.array(z.string())
    .min(1, 'At least one language required'),

  organization: z.string().optional(),

  location: z.string().optional(),

  bio: z.string().max(500).optional(),

  skills_description: z.string()
    .min(50, 'Skills description must be at least 50 characters')
    .max(3000),

  motivation_tags: z.array(z.string())
    .max(10)
    .default([]),

  availability_hours_week: z.number()
    .min(1).max(80)
    .default(5),
})

export type CreateProfileInput = z.infer<typeof CreateProfileSchema>

export const UpdateProfileSchema = CreateProfileSchema.partial()
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>

// ─── Match response schema ────────────────────────────────────────────────────

export const MatchResponseSchema = z.object({
  status: z.enum(['accepted', 'declined']),
  decline_reason: z.string().optional(),
})

export type MatchResponseInput = z.infer<typeof MatchResponseSchema>

// ─── Peer rating schema ───────────────────────────────────────────────────────

export const PeerRatingSchema = z.object({
  team_id: z.string().uuid(),

  rated_user_id: z.string().uuid(),

  expertise_matched_claim: z.number()
    .int().min(1).max(5),

  unique_contribution: z.number()
    .int().min(1).max(5),

  reliability: z.number()
    .int().min(1).max(5),

  notes: z.string().max(500).optional(),
})

export type PeerRatingInput = z.infer<typeof PeerRatingSchema>

// ─── Verified output schema ───────────────────────────────────────────────────

export const VerifiedOutputSchema = z.object({
  type: z.enum(['paper', 'repo', 'patent', 'project', 'certification']),
  title: z.string().min(2).max(200),
  url: z.string().url(),
  domain_tags: z.array(z.string()).default([]),
})

export type VerifiedOutputInput = z.infer<typeof VerifiedOutputSchema>
