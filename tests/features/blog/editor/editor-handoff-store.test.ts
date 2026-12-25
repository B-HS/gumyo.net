import { expect, test } from 'bun:test'
import { HANDOFF_TTL_MS } from '@features/blog/editor/editor.constant'
import type { EditorHandoff } from '@features/blog/editor/editor.type'
import { EDITOR_HANDOFF_STORE } from '@features/blog/editor/editor-handoff-store'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'

const HANDOFF: EditorHandoff = {
    postId: 7,
    values: EMPTY_EDITOR_VALUES,
    activeTab: 'settings',
    schedule: { mode: 'now', date: '', time: '' },
    lastSavedAt: null,
    conflict: null,
    writtenAt: 1000,
}

test('같은 글의 60초 안의 값만 이어받고 다른 글은 지우지 못한다', () => {
    EDITOR_HANDOFF_STORE.write(HANDOFF)

    expect(EDITOR_HANDOFF_STORE.peek(8, 1000)).toBeNull()
    expect(EDITOR_HANDOFF_STORE.peek(7, 1000 + HANDOFF_TTL_MS)).toBe(HANDOFF)
    expect(EDITOR_HANDOFF_STORE.peek(7, 1001 + HANDOFF_TTL_MS)).toBeNull()

    EDITOR_HANDOFF_STORE.clear(8)
    expect(EDITOR_HANDOFF_STORE.peek(7, 1000)).toBe(HANDOFF)
    EDITOR_HANDOFF_STORE.clear(7)
    expect(EDITOR_HANDOFF_STORE.peek(7, 1000)).toBeNull()
})
