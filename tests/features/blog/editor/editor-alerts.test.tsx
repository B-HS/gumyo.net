import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import type { EditorSession } from '@features/blog/editor/editor.type'
import { EditorBackupAlert } from '@features/blog/editor/editor-backup-alert.client'
import { EditorConflictAlert } from '@features/blog/editor/editor-conflict-alert.client'
import { EDITOR_ERROR_FALLBACK, EDITOR_ERROR_MESSAGE } from '@features/blog/editor/editor-error-message.constant'
import { EditorSaveAlert } from '@features/blog/editor/editor-save-alert.client'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { EditorStaleAlert } from '@features/blog/editor/editor-stale-alert.client'
import { EditorUnconfirmedCreateAlert } from '@features/blog/editor/editor-unconfirmed-create-alert.client'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'

const SAVED = createEditorSnapshot(null).saved

const createSession = (overrides: Partial<EditorSession> = {}): EditorSession => ({
    mode: 'create',
    saved: SAVED,
    operation: null,
    isSaving: false,
    isDirty: false,
    lastSavedAt: null,
    problem: null,
    isDraftStale: false,
    backupOffer: null,
    commentCount: 0,
    previewNow: '2026-12-25T00:00:00.000Z',
    schedule: { mode: 'now', date: '2026-12-25', time: '10:00' },
    scheduleError: null,
    setSchedule: () => {},
    requestSaveNow: () => {},
    requestPublish: () => {},
    requestUnpublish: async () => true,
    requestDiscardDraft: async () => true,
    retryProblem: () => {},
    dismissProblem: () => {},
    reloadLatest: () => {},
    overwriteConflict: () => {},
    keepStaleDraft: () => {},
    retryUnconfirmedCreate: () => {},
    restoreBackup: () => {},
    copyBackup: () => {},
    dismissBackup: () => {},
    markDeleted: () => {},
    activeTab: 'write',
    setActiveTab: () => {},
    categoryOptions: [],
    addCategory: async () => null,
    tagOptions: [],
    addTag: async () => null,
    bodyImages: [],
    images: [],
    uploadingImages: [],
    imageListState: 'ready',
    retryImageList: () => {},
    uploadImageFiles: () => {},
    uploadImageFile: async () => {
        throw new Error('uploadImageFile is not used by the alerts')
    },
    deleteImage: async () => 'deleted',
    bodyEditorRef: { current: null },
    ...overrides,
})

const renderAlert = (Alert: FC, overrides?: Partial<EditorSession>) =>
    render(
        <EditorSessionContext value={createSession(overrides)}>
            <Alert />
        </EditorSessionContext>,
    )

const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

const isDisabled = (name: string) => screen.getByRole('button', { name }).hasAttribute('disabled')

test('알릴 것이 없으면 아무 알림도 그리지 않는다', () => {
    for (const Alert of [EditorBackupAlert, EditorConflictAlert, EditorSaveAlert, EditorStaleAlert, EditorUnconfirmedCreateAlert]) {
        const { container, unmount } = renderAlert(Alert)
        expect(container.childElementCount).toBe(0)
        unmount()
    }
})

test('백업 알림은 입력을 시작하기 전에는 복원을, 시작한 뒤에는 복사를 권한다', () => {
    const restoreBackup = mock(() => {})
    const copyBackup = mock(() => {})
    const dismissBackup = mock(() => {})
    const offer = { values: EMPTY_EDITOR_VALUES, savedAt: '2026-12-24T15:00:00.000Z', postId: null }
    const actions = { restoreBackup, copyBackup, dismissBackup }

    const { container, unmount } = renderAlert(EditorBackupAlert, { ...actions, backupOffer: { ...offer, isInputStarted: false } })
    expect(container.querySelector('time')?.textContent).toBe('2026.12.25 00:00')
    expect(screen.queryByRole('button', { name: '제목 · 본문 복사' })).toBeNull()
    clickButton('복원')
    clickButton('버리기')
    expect(restoreBackup).toHaveBeenCalledTimes(1)
    expect(dismissBackup).toHaveBeenCalledTimes(1)
    unmount()

    renderAlert(EditorBackupAlert, { ...actions, backupOffer: { ...offer, isInputStarted: true } })
    expect(screen.queryByRole('button', { name: '복원' })).toBeNull()
    clickButton('제목 · 본문 복사')
    expect(copyBackup).toHaveBeenCalledTimes(1)
})

test('충돌 알림은 불러오는 동안 덮어쓰기를 막는다', () => {
    const reloadLatest = mock(() => {})
    const overwriteConflict = mock(() => {})
    const session = { problem: { kind: 'conflict', intent: 'save' }, reloadLatest, overwriteConflict } as const

    const { unmount } = renderAlert(EditorConflictAlert, session)
    clickButton('최신 내용 불러오기')
    clickButton('내 내용으로 덮어쓰기')
    expect(reloadLatest).toHaveBeenCalledTimes(1)
    expect(overwriteConflict).toHaveBeenCalledTimes(1)
    unmount()

    renderAlert(EditorConflictAlert, { ...session, operation: 'reload' })
    clickButton('최신 내용 불러오기')
    clickButton('내 내용으로 덮어쓰기')
    expect(reloadLatest).toHaveBeenCalledTimes(1)
    expect(overwriteConflict).toHaveBeenCalledTimes(1)
})

test('저장 실패 알림은 직접 누른 요청에만 이유와 함께 뜬다', () => {
    const retryProblem = mock(() => {})
    const dismissProblem = mock(() => {})
    const problem = { kind: 'error', intent: 'save', code: 'NETWORK', isExplicit: true } as const

    const automatic = renderAlert(EditorSaveAlert, { problem: { ...problem, isExplicit: false } })
    expect(automatic.container.childElementCount).toBe(0)
    automatic.unmount()

    const explicit = renderAlert(EditorSaveAlert, { problem, retryProblem, dismissProblem })
    expect(screen.getByText('저장하지 못했습니다')).toBeDefined()
    expect(screen.getByText(EDITOR_ERROR_MESSAGE.NETWORK)).toBeDefined()
    clickButton('다시 시도')
    clickButton('닫기')
    expect(retryProblem).toHaveBeenCalledTimes(1)
    expect(dismissProblem).toHaveBeenCalledTimes(1)
    explicit.unmount()

    renderAlert(EditorSaveAlert, { problem: { ...problem, code: 'SOMETHING_NEW' } })
    expect(screen.getByText(EDITOR_ERROR_FALLBACK)).toBeDefined()
})

test('작업본을 버린 뒤 불러오지 못한 알림은 닫을 수 없다', () => {
    renderAlert(EditorSaveAlert, { problem: { kind: 'error', intent: 'reload', code: 'NETWORK', isExplicit: true } })

    expect(screen.getByText('최신 내용을 불러오지 못했습니다')).toBeDefined()
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['최신 내용 불러오기'])
})

test('작업본 버리기는 확인한 뒤에만 부른다', async () => {
    const keepStaleDraft = mock(() => {})
    const requestDiscardDraft = mock(async () => true)
    renderAlert(EditorStaleAlert, { isDraftStale: true, saved: { ...SAVED, hasDraft: true }, keepStaleDraft, requestDiscardDraft })

    clickButton('작업본 계속 쓰기')
    expect(keepStaleDraft).toHaveBeenCalledTimes(1)

    clickButton('작업본 버리기')
    expect(requestDiscardDraft).not.toHaveBeenCalled()
    const confirmButton = within(screen.getByRole('alertdialog')).getByRole('button', { name: '작업본 버리기' })
    await act(async () => fireEvent.click(confirmButton))
    expect(requestDiscardDraft).toHaveBeenCalledTimes(1)
})

test('확인하지 못한 첫 저장은 다시 저장해도 같은 글에 이어진다고 알린다', () => {
    const retryUnconfirmedCreate = mock(() => {})
    const session = { problem: { kind: 'unconfirmed' }, retryUnconfirmedCreate } as const

    const { container, unmount } = renderAlert(EditorUnconfirmedCreateAlert, session)
    expect(container.textContent).toContain('같은 글에 이어서 저장됩니다')
    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('target')])).toEqual([
        ['초안 목록 열기', '/article?status=draft', '_blank'],
        ['공개 목록 열기', '/article', '_blank'],
    ])
    clickButton('다시 저장')
    expect(retryUnconfirmedCreate).toHaveBeenCalledTimes(1)
    unmount()

    renderAlert(EditorUnconfirmedCreateAlert, { ...session, operation: 'publish' })
    expect(isDisabled('다시 저장')).toBe(true)
})
