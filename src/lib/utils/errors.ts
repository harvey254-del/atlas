import { NextResponse } from 'next/server'

// ─── Error types ──────────────────────────────────────────────────────────────

export class AtlasError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
  ) {
    super(message)
    this.name = 'AtlasError'
  }
}

export class NotFoundError extends AtlasError {
  constructor(resource: string) {
    super(`${resource} not found`, 'NOT_FOUND', 404)
  }
}

export class UnauthorizedError extends AtlasError {
  constructor() { super('Unauthorized', 'UNAUTHORIZED', 401) }
}

export class ForbiddenError extends AtlasError {
  constructor() { super('Forbidden', 'FORBIDDEN', 403) }
}

export class ValidationError extends AtlasError {
  constructor(message: string, public details?: any) {
    super(message, 'VALIDATION_ERROR', 422)
  }
}

export class ConflictError extends AtlasError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409)
  }
}

// ─── API response helpers ─────────────────────────────────────────────────────

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status })
}

export function created<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 })
}

export function handleApiError(error: unknown) {
  if (error instanceof AtlasError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    )
  }

  if (error && typeof error === 'object' && 'issues' in error) {
    return NextResponse.json(
      { error: 'Validation failed', code: 'VALIDATION_ERROR', details: error },
      { status: 422 }
    )
  }

  console.error('[Atlas] Unhandled API error:', error)
  return NextResponse.json(
    { error: 'Internal server error', code: 'INTERNAL_ERROR' },
    { status: 500 }
  )
}

// ─── Route handler wrapper ────────────────────────────────────────────────────
// Accepts optional second argument for dynamic route params (Next.js App Router)

export function apiHandler<TParams = any>(
  handler: (req: Request, ctx?: { params: TParams }) => Promise<NextResponse>
) {
  return async (req: Request, ctx?: { params: TParams }): Promise<NextResponse> => {
    try {
      return await handler(req, ctx)
    } catch (error) {
      return handleApiError(error)
    }
  }
}
