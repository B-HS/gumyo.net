import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { EditorSession } from '@features/blog/editor/editor.type'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { createEditorSession } from '@tests/support/create-editor-session'
import { EditorBottomBar } from '@widgets/blog/editor/editor-bottom-bar.client'

const { saved: UNSAVED, schedule: NOW } = createEditorSession()
const SCHEDULE = { ...NOW, mode: 'schedule' } as const
const SAVED_AT = '2026-12-25T05:32:00.000Z'

const renderBar = (overrides: Partial<EditorSession> = {}) =>
    render(
        <EditorSessionContext value={createEditorSession(overrides)}>
            <EditorBottomBar />
        </EditorSessionContext>,
    )

test.each([
    ['unsaved', NOW, ['초안 저장', '발행']],
    ['draft', SCHEDULE, ['초안 저장', '예약 발행']],
    ['scheduled', SCHEDULE, ['초안 저장', '예약 변경']],
    ['scheduled', NOW, ['초안 저장', '지금 발행']],
    ['published', NOW, ['변경 발행']],
] as const)('%s 글의 단추 %#', (status, schedule, labels) => {
    renderBar({ saved: { ...UNSAVED, status }, schedule })

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([...labels])
})

test('바뀐 것이 없어도 저장과 발행을 누를 수 있다', () => {
    const [requestSaveNow, requestPublish] = [mock(() => {}), mock(() => {})]
    renderBar({ requestSaveNow, requestPublish })
    fireEvent.click(screen.getByRole('button', { name: '초안 저장' }))
    fireEvent.click(screen.getByRole('button', { name: '발행' }))

    expect([requestSaveNow.mock.calls.length, requestPublish.mock.calls.length]).toEqual([1, 1])
})

test.each(['save', 'publish', 'unpublish', 'discard', 'reload'] as const)('%s 하는 중에는 둘 다 막는다', (operation) => {
    const [requestSaveNow, requestPublish] = [mock(() => {}), mock(() => {})]
    renderBar({ operation, requestSaveNow, requestPublish })
    screen.getAllByRole('button').forEach((button) => fireEvent.click(button))

    expect([requestSaveNow.mock.calls.length, requestPublish.mock.calls.length]).toEqual([0, 0])
})

test.each<[Partial<EditorSession>, string]>([
    [{}, ''],
    [{ isSaving: true, isDirty: true }, '저장 중'],
    [{ problem: { kind: 'conflict', intent: 'save' }, isDirty: true }, '저장 충돌'],
    [{ problem: { kind: 'unconfirmed' }, isDirty: true }, '저장 확인 필요'],
    [{ problem: { kind: 'incomplete', fields: ['title', 'categoryId'] }, isDirty: true }, '저장 안 된 변경 · 제목, 카테고리 비어 있음'],
    [{ problem: { kind: 'invalid' }, isDirty: true }, '저장 실패'],
    [{ problem: { kind: 'error', intent: 'save', code: 'NETWORK', isExplicit: false }, isDirty: true }, '저장 실패'],
    [{ isDirty: true, lastSavedAt: SAVED_AT }, '저장 안 된 변경'],
    [{ lastSavedAt: SAVED_AT }, '저장됨 14:32'],
    [{ lastSavedAt: SAVED_AT, saved: { ...UNSAVED, hasDraft: true } }, '작업본 저장됨 14:32'],
])('저장 상태를 알린다 %#', (session, label) => {
    renderBar(session)

    expect(screen.getByRole('status').textContent).toBe(label)
})
