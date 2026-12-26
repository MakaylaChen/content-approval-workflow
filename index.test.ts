import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, publicView, transition, type Result } from './index.ts'

function accepted(result: Result) {
  assert.ok(result.ok)
  return result.state
}

const draft = accepted(transition(initial, 0, { type: 'submit', text: '  A  ' }))
const live = accepted(transition(draft, 1, { type: 'approve', revision: 1 }))
const edit = accepted(transition(live, 2, { type: 'submit', text: 'B' }))

test('first submission is private; approval publishes the trimmed text', () => {
  assert.equal(publicView(draft), null)
  assert.deepEqual(publicView(live), { id: 1, text: 'A' })
})

test('the public response drops extra storage fields', () => {
  const published = { id: 1, text: 'A', internalNote: 'draft history' }
  assert.deepEqual(publicView({ ...edit, published }), { id: 1, text: 'A' })
})

test('reviewing a replacement leaves the old text online', () => {
  assert.deepEqual(publicView(edit), publicView(live))
  const updated = accepted(transition(edit, 3, { type: 'approve', revision: 3 }))
  assert.deepEqual(publicView(updated), { id: 3, text: 'B' })
  assert.equal(updated.pending, null)
  assert.equal(publicView(edit)?.text, 'A')
})

for (const type of ['withdraw', 'reject'] as const) {
  test(type + ' removes only the pending revision', () => {
    const after = accepted(transition(edit, 3, { type, revision: 3 }))
    assert.equal(after.pending, null)
    assert.deepEqual(publicView(after), publicView(live))
    assert.deepEqual(transition(after, 4, { type: 'approve', revision: 3 }),
      { ok: false, reason: 'no-pending' })
  })
}

test('a newer draft invalidates an earlier review even after a state refresh', () => {
  const next = accepted(transition(edit, 3, { type: 'submit', text: 'C' }))
  const old = { type: 'approve', revision: 3 } as const
  assert.deepEqual(transition(next, 3, old), { ok: false, reason: 'conflict' })
  assert.deepEqual(transition(next, 4, old), { ok: false, reason: 'wrong-revision' })
  assert.equal(next.pending?.text, 'C')
})

test('blank submissions and duplicate decisions have no effect', () => {
  assert.deepEqual(transition(edit, 3, { type: 'submit', text: '  ' }),
    { ok: false, reason: 'empty' })
  assert.deepEqual(transition(live, 1, { type: 'approve', revision: 1 }),
    { ok: false, reason: 'conflict' })
})
