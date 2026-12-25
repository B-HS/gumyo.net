import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, renderHook } from '@testing-library/react'
import { createMailboxDraft } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { DRAFT_AUTOSAVE_DEBOUNCE_MS, useDraftAutosave } from '@widgets/mail/compose-dialog/use-draft-autosave'
import type { ComposeDraftValues } from '@widgets/mail/compose-form/compose-form.client'

const BASELINE: ComposeDraftValues = { accountId: 1, to: [], cc: [], bcc: [], subject: '', bodyHtml: '' }

const createDraftResponse = (id: number) => createDataResponse(createMailboxDraft({ id }))
const answer = mock(async () => createDraftResponse(1))
const realSetTimeout = globalThis.setTimeout
let calls: HubCall[] = []
let debounceCb: (() => unknown) | null = null

beforeEach(() => {
    debounceCb = null
    answer.mockReset()
    calls = stubHub(() => answer())
    globalThis.setTimeout = ((fn: () => void, delay?: number, ...args: unknown[]) => {
        if (delay === DRAFT_AUTOSAVE_DEBOUNCE_MS) {
            debounceCb = fn
            return realSetTimeout(() => {}, 0)
        }
        return realSetTimeout(fn, delay, ...args)
    }) as typeof setTimeout
})

afterEach(async () => {
    globalThis.setTimeout = realSetTimeout
    await act(async () => cleanup())
    mock.restore()
})

const fireDebounce = async () => {
    await act(async () => {
        await debounceCb?.()
    })
}

const deferred = () => Promise.withResolvers<Response>()

const renderAutosave = (initialProps: { open: boolean; initialDraftId: number | null } = { open: true, initialDraftId: null }) =>
    renderHook((props: { open: boolean; initialDraftId: number | null }) => useDraftAutosave(props), {
        wrapper: createMailWrapper(),
        initialProps,
    })

describe('useDraftAutosave', () => {
    it('debounces changes, then POSTs to create and PUTs to update', async () => {
        answer.mockResolvedValueOnce(createDraftResponse(42)).mockResolvedValueOnce(createDraftResponse(42))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Hi' }))
        expect(answer).not.toHaveBeenCalled()

        await fireDebounce()
        expect(calls[0].method).toBe('POST')
        expect(calls[0].path).toContain('/api/mail/drafts')

        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Hi again' }))
        await fireDebounce()
        expect(calls[1].method).toBe('PUT')
        expect(calls[1].path).toContain('/api/mail/drafts/42')
    })

    it('does not save when nothing changed from the initial values', async () => {
        answer.mockImplementation(async () => createDraftResponse(1))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        await act(async () => {
            await result.current.flush()
        })
        expect(answer).not.toHaveBeenCalled()
    })

    it('drops invalid / in-progress recipient chips from the saved payload', async () => {
        answer.mockImplementation(async () => createDraftResponse(3))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() =>
            result.current.notifyChange({
                ...BASELINE,
                to: [
                    { name: '', address: 'valid@example.com' },
                    { name: '', address: 'not-an-email' },
                ],
            }),
        )
        await fireDebounce()

        const body = calls[0].body
        expect(body).toMatchObject({ to: [{ name: '', address: 'valid@example.com' }] })
    })

    it('flush saves a pending change immediately without waiting for the debounce', async () => {
        answer.mockImplementation(async () => createDraftResponse(7))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Draft' }))
        expect(answer).not.toHaveBeenCalled()

        await act(async () => {
            await result.current.flush()
        })
        expect(answer).toHaveBeenCalledTimes(1)
        expect(calls[0].method).toBe('POST')
    })

    it('deletes the created draft after a successful send', async () => {
        answer.mockResolvedValueOnce(createDraftResponse(99)).mockResolvedValueOnce(createDataResponse({ deleted: true }))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'X' }))
        await fireDebounce()

        await act(async () => {
            await result.current.bindDeleteAfterSend()()
        })
        const deleteCall = calls.find(({ method }) => method === 'DELETE')
        expect(deleteCall?.path).toContain('/api/mail/drafts/99')
    })

    it('deleteAfterSend is a no-op when no draft was created', async () => {
        answer.mockImplementation(async () => createDraftResponse(1))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        await act(async () => {
            await result.current.bindDeleteAfterSend()()
        })
        expect(answer).not.toHaveBeenCalled()
    })

    it('deletes the draft created by the closing flush when the send succeeds after the dialog was closed', async () => {
        const create = deferred()
        answer.mockReturnValueOnce(create.promise).mockResolvedValueOnce(createDataResponse({ deleted: true }))
        const { result, rerender } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Sending' }))
        const deleteDraftAfterSend = result.current.bindDeleteAfterSend()
        let flushPromise: Promise<boolean> = Promise.resolve(true)
        await act(async () => {
            flushPromise = result.current.flush()
        })
        rerender({ open: false, initialDraftId: null })

        await act(async () => {
            create.resolve(createDraftResponse(61))
            await deleteDraftAfterSend()
            await flushPromise
        })
        const deleteCall = calls.find(({ method }) => method === 'DELETE')
        expect(deleteCall?.path).toContain('/api/mail/drafts/61')
    })
})

describe('useDraftAutosave session lifecycle', () => {
    it('saves the last input typed while a save was in flight when the dialog closes', async () => {
        const create = deferred()
        answer.mockReturnValueOnce(create.promise).mockResolvedValueOnce(createDraftResponse(42))
        const { result, rerender } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'First' }))
        let firstSave: Promise<unknown> = Promise.resolve()
        await act(async () => {
            firstSave = Promise.resolve(debounceCb?.())
        })
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'First and last' }))
        let flushPromise: Promise<boolean> = Promise.resolve(true)
        await act(async () => {
            flushPromise = result.current.flush()
        })
        rerender({ open: false, initialDraftId: null })

        await act(async () => {
            create.resolve(createDraftResponse(42))
            await firstSave
            expect(await flushPromise).toBe(true)
        })

        expect(answer).toHaveBeenCalledTimes(2)
        const { method, path, body } = calls[1]
        expect(path).toContain('/api/mail/drafts/42')
        expect(method).toBe('PUT')
        expect(body).toMatchObject({ subject: 'First and last' })
    })

    it('does not reuse a draft id from a create that finished after the dialog was closed and reopened', async () => {
        const create = deferred()
        answer.mockReturnValueOnce(create.promise).mockResolvedValueOnce(createDraftResponse(77))
        const { result, rerender } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Old draft' }))
        let oldFlush: Promise<boolean> = Promise.resolve(true)
        await act(async () => {
            oldFlush = result.current.flush()
        })
        rerender({ open: false, initialDraftId: null })
        rerender({ open: true, initialDraftId: null })

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'New draft' }))
        await act(async () => {
            create.resolve(createDraftResponse(76))
            await oldFlush
        })
        await act(async () => {
            await result.current.flush()
        })

        expect(answer).toHaveBeenCalledTimes(2)
        const { method, path, body } = calls[1]
        expect(path).not.toContain('/api/mail/drafts/76')
        expect(method).toBe('POST')
        expect(body).toMatchObject({ subject: 'New draft' })
    })

    it('flush reports a failed save so the caller can tell the user', async () => {
        answer.mockImplementation(async () => createErrorResponse(500, 'X', 'fail'))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Lost?' }))
        let isSaved = true
        await act(async () => {
            isSaved = await result.current.flush()
        })
        expect(isSaved).toBe(false)
    })

    it('saves again when a change is reverted after it was saved', async () => {
        answer.mockResolvedValueOnce(createDraftResponse(5)).mockResolvedValueOnce(createDraftResponse(5))
        const { result } = renderAutosave()
        const chip = { name: '', address: 'kim@example.com' }

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, to: [chip] }))
        await fireDebounce()
        act(() => result.current.notifyChange(BASELINE))
        await fireDebounce()

        expect(answer).toHaveBeenCalledTimes(2)
        const { method, body } = calls[1]
        expect(method).toBe('PUT')
        expect(body).toMatchObject({ to: [] })
    })
})

describe('useDraftAutosave sending account', () => {
    it('treats an account-only change as a draft change', async () => {
        answer.mockImplementation(async () => createDraftResponse(8))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Hello' }))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Hello', accountId: 2 }))
        await act(async () => {
            await result.current.flush()
        })

        expect(answer).toHaveBeenCalledTimes(1)
        const { method, body } = calls[0]
        expect(method).toBe('POST')
        expect(body).toMatchObject({ accountId: 2 })
    })

    it('includes accountId in the update only when the sending account changed', async () => {
        answer.mockImplementation(async () => createDraftResponse(9))
        const { result } = renderAutosave({ open: true, initialDraftId: 9 })

        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Resumed' }))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Resumed!' }))
        await fireDebounce()
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Resumed!', accountId: 2 }))
        await fireDebounce()

        expect(answer).toHaveBeenCalledTimes(2)
        const firstBody = calls[0].body
        const secondBody = calls[1].body
        expect(calls[1].path).toContain('/api/mail/drafts/9')
        expect(firstBody).not.toHaveProperty('accountId')
        expect(secondBody).toMatchObject({ accountId: 2 })
    })

    it('does not create a draft whose body is only the new account signature, but does once the user writes', async () => {
        answer.mockImplementation(async () => createDraftResponse(10))
        const signatures: Record<number, string> = { 1: '<p>-- <br>Alice</p>', 2: '<p>-- <br>Bob</p>' }
        const { result } = renderHook(
            () => useDraftAutosave({ open: true, initialDraftId: null, resolveSignatureHtml: (accountId) => signatures[accountId] ?? '' }),
            { wrapper: createMailWrapper() },
        )

        act(() => result.current.notifyChange({ ...BASELINE, bodyHtml: signatures[1] }))
        act(() => result.current.notifyChange({ ...BASELINE, accountId: 2, bodyHtml: signatures[2] }))
        await fireDebounce()
        await act(async () => {
            await result.current.flush()
        })
        expect(answer).not.toHaveBeenCalled()

        act(() => result.current.notifyChange({ ...BASELINE, accountId: 2, bodyHtml: `<p>Hi</p>${signatures[2]}` }))
        await act(async () => {
            await result.current.flush()
        })
        expect(answer).toHaveBeenCalledTimes(1)
        expect(calls[0].method).toBe('POST')
    })
})

describe('useDraftAutosave leaving the page', () => {
    it('saves the last input when the screen goes away before the debounce ends', async () => {
        answer.mockImplementation(async () => createDraftResponse(12))
        const { result, unmount } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, subject: 'Leaving' }))
        await act(async () => unmount())

        expect(calls.map(({ method }) => method)).toEqual(['POST'])
        expect(calls[0].body).toMatchObject({ subject: 'Leaving' })
    })

    it('saves a draft whose body is only an image', async () => {
        answer.mockImplementation(async () => createDraftResponse(13))
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, bodyHtml: '<p><img src="https://files.example.com/a.png"></p>' }))
        await fireDebounce()

        expect(calls.map(({ method }) => method)).toEqual(['POST'])
    })

    it('does not save a body of blank characters', async () => {
        const { result } = renderAutosave()

        act(() => result.current.notifyChange(BASELINE))
        act(() => result.current.notifyChange({ ...BASELINE, bodyHtml: '<p>&nbsp;\xa0 </p>' }))
        await fireDebounce()

        expect(calls).toHaveLength(0)
    })
})
