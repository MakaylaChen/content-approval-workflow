export type Revision = Readonly<{ id: number; text: string }>
export type State = Readonly<{
  version: number
  published: Revision | null
  pending: Revision | null
}>

export const initial: State = { version: 0, published: null, pending: null }

type Command =
  | { type: 'submit'; text: string }
  | { type: 'approve' | 'reject' | 'withdraw'; revision: number }

export type Result =
  | { ok: true; state: State }
  | { ok: false; reason: 'conflict' | 'empty' | 'no-pending' | 'wrong-revision' | 'invalid-action' }

export function transition(state: State, expectedVersion: number, action: Command): Result {
  if (state.version !== expectedVersion) return { ok: false, reason: 'conflict' }

  const version = state.version + 1
  if (action.type === 'submit') {
    const text = action.text.trim()
    if (!text) return { ok: false, reason: 'empty' }
    const pending = { id: version, text }
    return { ok: true, state: { ...state, version, pending } }
  }

  if (!state.pending) return { ok: false, reason: 'no-pending' }
  if (action.revision !== state.pending.id) return { ok: false, reason: 'wrong-revision' }

  switch (action.type) {
    case 'approve':
      return { ok: true, state: { version, published: state.pending, pending: null } }
    case 'reject':
    case 'withdraw':
      return { ok: true, state: { ...state, version, pending: null } }
    default:
      return { ok: false, reason: 'invalid-action' }
  }
}

// Only expose fields that belong in the public response.
export function publicView(state: State): Revision | null {
  const live = state.published
  return live && { id: live.id, text: live.text }
}
