import Anthropic from '@anthropic-ai/sdk'
import { DecompositionResult, Problem } from '@/types'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

// ─── The Decomposition Prompt ─────────────────────────────────────────────────
// This is the most critical prompt in the system.
// It converts a human-written problem into a precise, matchable sub-problem graph.

const SYSTEM_PROMPT = `You are the problem decomposition engine for Atlas — a platform that matches
human expertise to the world's most important unsolved problems.

Your job is to take a real-world problem and decompose it into a dependency graph of
specific, independently-solvable sub-problems — each of which can be assigned to a
person or small group with the exact right skills.

RULES:
1. Sub-problems must be SPECIFIC and ACTIONABLE — not vague categories.
   BAD: "Understand the local context"
   GOOD: "Map antibiotic resistance patterns across 6 district hospitals in Rajasthan
          using existing WHO GLASS protocol, covering top 8 surgical pathogens"

2. Required skills must describe TASKS, not job titles.
   BAD: { "name": "microbiologist" }
   GOOD: { "name": "Can design and interpret MIC tests for Gram-negative bacteria",
           "description": "Must be able to run or supervise minimum inhibitory
           concentration testing and interpret resistance patterns",
           "depth": "expert", "is_critical": true }

3. Success criteria must be VERIFIABLE — someone must be able to say definitively
   whether this sub-problem is solved or not.
   BAD: "Better understanding of the problem"
   GOOD: "Resistance profile map for ≥5 target districts, lab-confirmed, covering
          top 8 surgical pathogens, formatted for WHO GLASS reporting"

4. Dependencies must be real — only mark A depends-on B if B's output is genuinely
   required before A can start.

5. Geographic constraints are real — if sub-problem A requires someone physically
   present in a location, or with fluency in a specific language, state it.

6. Be honest about difficulty. If a problem is too vague to decompose, say so in
   solvability_assessment and ask for more specificity.

OUTPUT FORMAT: You must return ONLY valid JSON matching this exact schema:
{
  "sub_problems": [
    {
      "title": "string (max 80 chars)",
      "description": "string (2-4 sentences, precise)",
      "required_skills": [
        {
          "name": "string (task description, max 100 chars)",
          "description": "string (what this person must actually be able to do)",
          "depth": "surface" | "working" | "expert",
          "is_critical": boolean
        }
      ],
      "success_criteria": "string (verifiable outcome, 1-3 sentences)",
      "depends_on_indices": [0, 1],  // 0-based indices of sub_problems array
      "geographic_constraints": ["string"],
      "estimated_weeks": number
    }
  ],
  "team_shape": {
    "min_members": number,
    "max_members": number,
    "required_domains": ["string"],
    "geographic_requirements": ["string"],
    "estimated_total_weeks": number
  },
  "solvability_assessment": "string (honest assessment of feasibility)",
  "key_dependencies": ["string (external things the team will need — data, access, funding)"]
}

Return ONLY the JSON object. No preamble, no explanation, no markdown fences.`

// ─── Main decomposition function ──────────────────────────────────────────────

export async function decomposeProblem(problem: Pick<Problem,
  'id' | 'title' | 'description' | 'domain' | 'geographic_focus' | 'resources_available'
>): Promise<DecompositionResult> {

  const userPrompt = `
Problem Title: ${problem.title}

Description:
${problem.description}

Domain: ${problem.domain}
Geographic Focus: ${problem.geographic_focus.join(', ') || 'Global'}
Available Resources: ${problem.resources_available || 'None specified'}

Decompose this problem into a precise sub-problem dependency graph.
Generate between 3 and 7 sub-problems. Focus on what a team of 3-6 people
could realistically make meaningful progress on within 3-6 months.
`.trim()

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    temperature: 0,  // deterministic — we want precision, not creativity
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
  })

  const content = response.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from decomposition model')
  }

  let parsed: Omit<DecompositionResult, 'problem_id'>
  try {
    parsed = JSON.parse(content.text)
  } catch {
    throw new Error(`Decomposition model returned invalid JSON: ${content.text.slice(0, 200)}`)
  }

  // Convert depends_on_indices to temp placeholders — real IDs get set after DB insert
  const subProblems = parsed.sub_problems.map((sp, i) => ({
    problem_id: problem.id,
    title: sp.title,
    description: sp.description,
    required_skills: sp.required_skills,
    success_criteria: sp.success_criteria,
    depends_on_ids: [],  // populated after DB insert with real UUIDs
    geographic_constraints: sp.geographic_constraints,
    estimated_weeks: sp.estimated_weeks,
    _depends_on_indices: (sp as any).depends_on_indices || [],  // temp, for resolution
    status: 'open' as const,
  }))

  return {
    problem_id: problem.id,
    sub_problems: subProblems,
    team_shape: parsed.team_shape,
    solvability_assessment: parsed.solvability_assessment,
    key_dependencies: parsed.key_dependencies,
  }
}

// ─── Match explanation generator ──────────────────────────────────────────────
// Generates a human-readable, personalized explanation of why someone was matched.

export async function generateMatchExplanation(params: {
  userName: string
  subProblemTitle: string
  subProblemDescription: string
  userSkillsDescription: string
  matchScore: number
  coverageContribution: string[]
}): Promise<string> {

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    temperature: 0.3,
    system: `You write brief, honest, specific explanations of why a person was matched
to a problem. 2-3 sentences max. Be specific about what in their skills aligns with
what the problem needs. Do not be sycophantic. Do not use phrases like "perfect match"
or "uniquely positioned". Just state the factual connection clearly.`,
    messages: [{
      role: 'user',
      content: `Person: ${params.userName}
Their skills: ${params.userSkillsDescription}
Sub-problem: ${params.subProblemTitle}
Sub-problem description: ${params.subProblemDescription}
Match score: ${(params.matchScore * 100).toFixed(0)}%
Specific skills they contribute: ${params.coverageContribution.join(', ')}

Write a 2-3 sentence explanation of why they were matched to this specific sub-problem.`
    }],
  })

  const content = response.content[0]
  return content.type === 'text' ? content.text : 'Match based on skills alignment.'
}
