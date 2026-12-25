import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import type { PostCreateRequest, PostDraftSaveRequest, PostMutationResult, PostPublishRequest } from '@entities/post/post-admin.schema'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { AUTOSAVE_DEBOUNCE_MS, AUTOSAVE_RETRY_MS, BACKUP_DEBOUNCE_MS, EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import type { EditorHandoff, EditorSnapshot } from '@features/blog/editor/editor.type'
import { EDITOR_BACKUP_STORAGE } from '@features/blog/editor/editor-backup-storage'
import { EDITOR_HANDOFF_STORE } from '@features/blog/editor/editor-handoff-store'
import { useEditorForm } from '@features/blog/editor/use-editor-form'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { POST_DETAIL } from '@tests/support/post-fixture'

const POST_ID = 7
const NOW = '2026-12-25T00:00:00.000Z'
const LOST = createActionFailure(new ApiError('NETWORK'))
const BAD_GATEWAY = createActionFailure(new ApiError('SOMETHING', undefined, { status: 502 }))
const CONFLICT = createActionFailure(new ApiError('SOMETHING_CHANGED', undefined, { status: 409 }))
const REJECTED = createActionFailure(new ApiError('SOMETHING_REJECTED', undefined, { status: 422 }))
const OLD_KEY = '0f8fad5b-d9cb-469f-a165-70867728950e'

const CHANGED_REVISION = '3.0'
const DRAFT_SAVED = { success: true as const, data: { postId: POST_ID, target: 'post' as const, revision: '1.1', savedAt: NOW } }

const createSaved = (status: PostMutationResult['status'], revision = '0.0', publishedAt: string | null = null) => ({
    success: true as const,
    data: { postId: POST_ID, status, publishedAt, revision },
})

type Mutation = ActionResult<PostMutationResult>
type DraftSave = ActionResult<{ postId: number; target: 'post' | 'draft'; revision: string; savedAt: string }>

const createPost = mock<(input: PostCreateRequest) => Promise<Mutation>>()
const saveDraft = mock<(postId: number, input: PostDraftSaveRequest) => Promise<DraftSave>>()
const publishPost = mock<(postId: number, input: PostPublishRequest) => Promise<Mutation>>()
const unpublishPost = mock()
const fetchEditorState = mock()
const showMessage = mock()
const [showSuccess, showError] = [mock(), mock()]

mock.module('sonner', () => ({ toast: Object.assign(showMessage, { success: showSuccess, error: showError }) }))
mock.module('@entities/post/post.action', () => ({
    createPostAction: createPost,
    savePostDraftAction: saveDraft,
    publishPostAction: publishPost,
    unpublishPostAction: unpublishPost,
    discardPostDraftAction: mock(),
}))
mock.module('@entities/post/post.client', () => ({ fetchPostEditorState: fetchEditorState }))

const { useEditorController } = await import('@widgets/blog/editor/use-editor-controller')

const NEW_SNAPSHOT = createEditorSnapshot(null)
const EDITOR_STATE = { post: { ...POST_DETAIL, categoryId: 1, categoryName: '개발' }, draft: null, revision: '1.0' }
const PUBLISHED_SNAPSHOT = createEditorSnapshot(EDITOR_STATE)
const DRAFT_SNAPSHOT: EditorSnapshot = { ...PUBLISHED_SNAPSHOT, saved: { ...PUBLISHED_SNAPSHOT.saved, status: 'draft', publishedAt: null } }

const advance = (ms: number) =>
    act(async () => {
        jest.advanceTimersByTime(ms)
        await Array.from({ length: 30 }).reduce<Promise<void>>((previous) => previous.then(() => undefined), Promise.resolve())
    })

const renderEditor = async (initialSnapshot: EditorSnapshot, handoff: EditorHandoff | null = null) => {
    const view = renderHook(() => {
        const form = useEditorForm(handoff?.values ?? initialSnapshot.values)
        const mode = initialSnapshot.saved.postId === null ? 'create' : 'edit'
        return { form, controller: useEditorController({ form, mode, initialSnapshot, handoff }) }
    })
    await advance(1)
    const type = (title: string) =>
        act(async () => {
            view.result.current.form.setValue('title', title)
            view.result.current.form.setValue('description', '본문')
            view.result.current.form.setValue('categoryId', 1)
        })
    const run = async (name: 'requestSaveNow' | 'requestPublish' | 'retryUnconfirmedCreate' | 'restoreBackup' | 'dismissBackup' | 'reloadLatest') => {
        await act(async () => view.result.current.controller[name]())
        await advance(0)
    }

    return {
        type,
        run,
        read: () => view.result.current.controller,
        readTitle: () => view.result.current.form.getValues('title'),
        unmount: view.unmount,
    }
}

const readKeys = () => createPost.mock.calls.map(([input]) => input.createKey)

beforeEach(() => {
    jest.useFakeTimers({ now: new Date(NOW) })
    localStorage.clear()
    EDITOR_HANDOFF_STORE.clear(POST_ID)
    window.history.replaceState(null, '', '/write')
    ;[createPost, saveDraft, publishPost, unpublishPost, fetchEditorState, showMessage, showSuccess, showError].forEach((fake) => fake.mockReset())
    createPost.mockImplementation(async ({ isPublished }) => createSaved(isPublished ? 'published' : 'draft'))
    saveDraft.mockImplementation(async () => DRAFT_SAVED)
    publishPost.mockImplementation(async (_, { publishedAt }) =>
        publishedAt ? createSaved('scheduled', '2.0', publishedAt) : createSaved('published', '2.0', NOW),
    )
})

afterEach(() => {
    jest.useRealTimers()
})

describe('저장', () => {
    test('2초 뒤 새 글을 만들고 주소를 바꾼 뒤 다음 입력은 같은 글에 저장한다', async () => {
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('첫 제목')
        await advance(AUTOSAVE_DEBOUNCE_MS)
        expect(window.location.pathname).toBe('/edit/7')
        expect(editor.read()).toMatchObject({ isDirty: false, saved: { postId: POST_ID, status: 'draft' } })
        expect(EDITOR_BACKUP_STORAGE.read(null)).toBeNull()
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)).toBeNull()

        await editor.type('다음 제목')
        await advance(AUTOSAVE_DEBOUNCE_MS)
        expect(createPost).toHaveBeenCalledTimes(1)
        expect(saveDraft.mock.calls).toMatchObject([[POST_ID, { title: '다음 제목', revision: '0.0', force: false }]])
        expect(editor.readTitle()).toBe('다음 제목')
    })

    test('저장에 실패하면 백업을 두고 15초 뒤 다시 저장한다', async () => {
        saveDraft.mockResolvedValueOnce(LOST)
        const editor = await renderEditor(DRAFT_SNAPSHOT)
        await editor.type('고친 제목')
        await advance(AUTOSAVE_DEBOUNCE_MS)
        expect(editor.read().problem).toMatchObject({ kind: 'error', code: 'NETWORK' })
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('고친 제목')

        await advance(AUTOSAVE_RETRY_MS)
        expect(saveDraft).toHaveBeenCalledTimes(2)
        expect(editor.read()).toMatchObject({ problem: null, isDirty: false })
    })

    test('직접 누른 저장의 실패 알림은 이어진 자동 저장이 실패해도 남는다', async () => {
        saveDraft.mockResolvedValueOnce(REJECTED)
        saveDraft.mockResolvedValueOnce(LOST)
        const editor = await renderEditor(DRAFT_SNAPSHOT)
        await editor.type('고친 제목')
        await editor.run('requestSaveNow')
        await advance(AUTOSAVE_DEBOUNCE_MS)

        expect(saveDraft).toHaveBeenCalledTimes(2)
        expect(editor.read().problem).toEqual({ kind: 'error', intent: 'save', code: 'NETWORK', isExplicit: true })
    })

    test('코드를 모르는 409 는 충돌이고 덮어쓰면 force 로 보낸다', async () => {
        saveDraft.mockResolvedValueOnce(CONFLICT)
        const editor = await renderEditor(DRAFT_SNAPSHOT)
        await editor.type('고친 제목')
        await advance(AUTOSAVE_DEBOUNCE_MS)
        expect(editor.read().problem).toEqual({ kind: 'conflict', intent: 'save' })
        await advance(AUTOSAVE_RETRY_MS)
        expect(saveDraft).toHaveBeenCalledTimes(1)

        await act(async () => editor.read().overwriteConflict())
        await advance(0)
        expect(saveDraft.mock.calls[1]).toMatchObject([POST_ID, { force: true }])
        expect(editor.read().problem).toBeNull()
    })

    test('코드를 모르는 422 는 다시 시도할 수 있는 실패다', async () => {
        createPost.mockResolvedValueOnce(REJECTED)
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('제목')
        await editor.run('requestSaveNow')

        expect(editor.read().problem).toEqual({ kind: 'error', intent: 'save', code: 'SOMETHING_REJECTED', isExplicit: true })
        expect(showError).toHaveBeenCalledWith(EDITOR_TOAST.CREATE_FAILED)
    })
})

describe('확인하지 못한 첫 저장', () => {
    test.each([
        ['응답을 잃음', LOST],
        ['502', BAD_GATEWAY],
    ])('%s: 자동 저장을 멈추고, 고쳐서 다시 저장하면 같은 키로 이어서 저장한다', async (_, failure) => {
        createPost.mockResolvedValueOnce(failure)
        createPost.mockResolvedValueOnce(createSaved('draft'))
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('처음')
        await editor.run('requestSaveNow')
        expect(editor.read().problem).toEqual({ kind: 'unconfirmed' })

        await editor.type('고친 제목')
        await advance(AUTOSAVE_RETRY_MS * 2)
        expect(createPost).toHaveBeenCalledTimes(1)

        await editor.run('retryUnconfirmedCreate')
        const [firstKey, secondKey] = readKeys()
        expect(firstKey).toBeString()
        expect(secondKey).toBe(firstKey)
        expect(saveDraft.mock.calls).toMatchObject([[POST_ID, { title: '고친 제목', revision: '0.0', force: false }]])
        expect(editor.read()).toMatchObject({ isDirty: false, problem: null, saved: { postId: POST_ID, revision: '1.1' } })
    })

    test('이어서 저장하지 못하면 바뀐 내용으로 남기고 백업한다', async () => {
        createPost.mockResolvedValueOnce(LOST)
        saveDraft.mockResolvedValueOnce(LOST)
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('처음')
        await editor.run('requestSaveNow')
        await editor.run('retryUnconfirmedCreate')

        expect(editor.read()).toMatchObject({ isDirty: true, saved: { postId: POST_ID } })
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('처음')
        expect(EDITOR_BACKUP_STORAGE.read(null)).toBeNull()
        expect(showError).toHaveBeenLastCalledWith(EDITOR_TOAST.UPDATE_FAILED)
    })

    test('발행이 초안으로 돌아오면 이어서 발행한다', async () => {
        createPost.mockResolvedValueOnce(LOST)
        createPost.mockResolvedValueOnce(createSaved('draft'))
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('처음')
        await editor.run('requestSaveNow')
        await editor.type('발행할 제목')
        await editor.run('requestPublish')

        expect(new Set(readKeys()).size).toBe(1)
        expect(publishPost.mock.calls).toMatchObject([[POST_ID, { content: { title: '발행할 제목' }, revision: '0.0', force: false }]])
        expect(editor.read()).toMatchObject({ isDirty: false, problem: null, saved: { status: 'published', revision: '2.0' } })
        expect(showSuccess.mock.calls).toEqual([[EDITOR_TOAST.PUBLISHED]])
    })

    test.each([
        ['저장', 'requestSaveNow', 'save'],
        ['발행', 'requestPublish', 'publish'],
    ] as const)('백업을 복원해 %s할 때 다른 곳에서 고친 글이면 덮어쓰지 않고 충돌로 멈춘다', async (_, action, intent) => {
        const values = { ...NEW_SNAPSHOT.values, title: '옛 제목', description: '옛 본문', categoryId: 1 }
        EDITOR_BACKUP_STORAGE.write(null, { values, savedAt: NOW, createKey: OLD_KEY })
        createPost.mockResolvedValue(createSaved('draft', CHANGED_REVISION))
        saveDraft.mockImplementation(async (_id, input) => (input.revision === CHANGED_REVISION ? DRAFT_SAVED : CONFLICT))
        publishPost.mockImplementation(async (_id, input) => (input.revision === CHANGED_REVISION ? createSaved('published', '4.0', NOW) : CONFLICT))
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.run('restoreBackup')
        await editor.run(action)
        await advance(AUTOSAVE_RETRY_MS * 2)

        const requests = [...saveDraft.mock.calls, ...publishPost.mock.calls]
        expect(requests).toMatchObject([[POST_ID, { revision: '0.0', force: false }]])
        expect(editor.read()).toMatchObject({ isDirty: true, problem: { kind: 'conflict', intent }, saved: { postId: POST_ID } })
        expect(editor.readTitle()).toBe('옛 제목')
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('옛 제목')
    })

    test('충돌로 멈춘 편집기가 다시 만들어져도 충돌이 남고 자동으로 덮어쓰지 않는다', async () => {
        createPost.mockResolvedValueOnce(LOST)
        createPost.mockResolvedValueOnce(createSaved('draft', CHANGED_REVISION))
        saveDraft.mockResolvedValue(CONFLICT)
        const first = await renderEditor(NEW_SNAPSHOT)
        await first.type('옛 제목')
        await first.run('requestSaveNow')
        await first.run('retryUnconfirmedCreate')
        const handoff = EDITOR_HANDOFF_STORE.peek(POST_ID, Date.now())
        first.unmount()

        const latest = { ...DRAFT_SNAPSHOT, saved: { ...DRAFT_SNAPSHOT.saved, revision: CHANGED_REVISION } }
        const second = await renderEditor(latest, handoff)
        await advance(AUTOSAVE_RETRY_MS * 2)

        expect(saveDraft).toHaveBeenCalledTimes(1)
        expect(second.read()).toMatchObject({ problem: { kind: 'conflict', intent: 'save' }, saved: { revision: '0.0' } })
        expect(second.readTitle()).toBe('옛 제목')
    })

    test('첫 발행의 응답을 잃어도 확인하지 못한 저장으로 둔다', async () => {
        createPost.mockResolvedValueOnce(LOST)
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.type('제목')
        await editor.run('requestPublish')

        expect(editor.read().problem).toEqual({ kind: 'unconfirmed' })
        expect(EDITOR_BACKUP_STORAGE.read(null)?.createKey).toBe(readKeys()[0])
    })

    test('새로 연 화면에서 백업을 복원하면 백업의 키로 보내고 이어서 저장한다', async () => {
        EDITOR_BACKUP_STORAGE.write(null, { values: { ...NEW_SNAPSHOT.values, title: '백업' }, savedAt: NOW, createKey: OLD_KEY })
        const editor = await renderEditor(NEW_SNAPSHOT)
        await editor.run('restoreBackup')
        await editor.run('requestSaveNow')

        expect(readKeys()).toEqual([OLD_KEY])
        expect(saveDraft.mock.calls).toMatchObject([[POST_ID, { title: '백업' }]])
    })

    test('백업을 버리거나 저장이 끝난 뒤의 새 글은 키가 다르다', async () => {
        EDITOR_BACKUP_STORAGE.write(null, { values: { ...NEW_SNAPSHOT.values, title: '백업' }, savedAt: NOW, createKey: OLD_KEY })
        const first = await renderEditor(NEW_SNAPSHOT)
        await first.run('dismissBackup')
        await first.type('첫 글')
        await first.run('requestSaveNow')
        first.unmount()
        const second = await renderEditor(NEW_SNAPSHOT)
        await second.type('둘째 글')
        await second.run('requestSaveNow')

        expect(new Set([OLD_KEY, ...readKeys()]).size).toBe(3)
        expect(saveDraft).not.toHaveBeenCalled()
    })
})

describe('발행 알림', () => {
    test('초안을 처음 발행하면 발행했다고 알린다', async () => {
        const editor = await renderEditor(DRAFT_SNAPSHOT)
        await editor.run('requestPublish')
        expect(showSuccess.mock.calls).toEqual([[EDITOR_TOAST.PUBLISHED]])
    })

    test('예약하면 예약 시각을 알린다', async () => {
        const editor = await renderEditor(DRAFT_SNAPSHOT)
        await act(async () => editor.read().setSchedule({ mode: 'schedule', date: '2026-12-26', time: '10:00' }))
        await editor.run('requestPublish')
        expect(publishPost.mock.calls[0][1].publishedAt).toBe('2026-12-26T10:00:00+09:00')
        expect(showSuccess.mock.calls).toEqual([[EDITOR_TOAST.SCHEDULED, { description: '2026.12.26 10:00 KST' }]])
    })

    test('공개 글의 변경을 발행하면 수정했다고 알린다', async () => {
        const editor = await renderEditor(PUBLISHED_SNAPSHOT)
        await editor.type('고친 제목')
        await editor.run('requestPublish')
        expect(showSuccess.mock.calls).toEqual([[EDITOR_TOAST.UPDATED]])
    })
})

describe('백업', () => {
    test('저장본으로 되돌리면 이미 쓴 백업을 지운다', async () => {
        const editor = await renderEditor(PUBLISHED_SNAPSHOT)
        await editor.type('고친 제목')
        await advance(BACKUP_DEBOUNCE_MS)
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('고친 제목')

        await editor.type(PUBLISHED_SNAPSHOT.values.title)
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)).toBeNull()
    })

    test('복원 안내가 떠 있으면 저장본과 같아도 백업을 지우지 않는다', async () => {
        EDITOR_BACKUP_STORAGE.write(POST_ID, { values: { ...PUBLISHED_SNAPSHOT.values, title: '백업' }, savedAt: '2099-01-01T00:00:00.000Z' })
        const editor = await renderEditor(PUBLISHED_SNAPSHOT)
        await editor.type(PUBLISHED_SNAPSHOT.values.title)

        expect(editor.read().backupOffer).toMatchObject({ postId: POST_ID })
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('백업')
    })

    test('최신 내용을 불러와도 지금까지의 입력을 백업에 남긴다', async () => {
        saveDraft.mockResolvedValueOnce(CONFLICT)
        fetchEditorState.mockResolvedValueOnce({ ...EDITOR_STATE, post: { ...EDITOR_STATE.post, title: '최신 제목' }, revision: '5.0' })
        const editor = await renderEditor(PUBLISHED_SNAPSHOT)
        await editor.type('내 입력')
        await advance(AUTOSAVE_DEBOUNCE_MS)
        await editor.run('reloadLatest')

        expect(editor.readTitle()).toBe('최신 제목')
        expect(editor.read()).toMatchObject({ problem: null, isDirty: false, saved: { revision: '5.0' } })
        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('내 입력')
    })

    test('저장하기 전에 화면을 떠나면 입력을 백업한다', async () => {
        const editor = await renderEditor(PUBLISHED_SNAPSHOT)
        await editor.type('떠나기 전')
        editor.unmount()
        await advance(AUTOSAVE_RETRY_MS)

        expect(EDITOR_BACKUP_STORAGE.read(POST_ID)?.values.title).toBe('떠나기 전')
        expect(saveDraft).not.toHaveBeenCalled()
    })
})
