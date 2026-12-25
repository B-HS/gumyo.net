import { afterEach, describe, expect, it, mock } from 'bun:test'
import { notifyManager } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { MailboxUpload } from '@entities/mailbox/mailbox.schema'
import { createMailboxUpload } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { useAttachments } from '@widgets/mail/compose-form/use-attachments'

notifyManager.setScheduler(queueMicrotask)

const PDF = createMailboxUpload({ id: 1, filename: 'a.pdf', url: 'https://files.example.com/a.pdf' })
const USED_IMAGE = createMailboxUpload({ id: 2, filename: 'used.png', url: 'https://files.example.com/used.png', isInline: true })
const REMOVED_IMAGE = createMailboxUpload({ id: 3, filename: 'removed.png', url: 'https://files.example.com/removed.png', isInline: true })
const BODY_HTML = `<p>hi</p><img src="${USED_IMAGE.url}">`

const renderAttachments = (uploads: MailboxUpload[] = []) => {
    const answers = uploads.values()
    const calls = stubHub(({ method }) => {
        if (method === 'DELETE') return createDataResponse({ deleted: true })
        const { value } = answers.next()
        return value ? createDataResponse(value) : createErrorResponse(500, 'UPLOAD_FAILED', 'Upload failed')
    })
    const { result } = renderHook(() => useAttachments(), { wrapper: createMailWrapper() })
    const listDeletedPaths = () => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

    return { result, listDeletedPaths }
}

const uploadAll = async (result: ReturnType<typeof renderAttachments>['result']) => {
    await act(async () => result.current.uploadAttachment(new File(['a'], PDF.filename)))
    await act(async () => result.current.uploadInlineImage(new File(['b'], USED_IMAGE.filename)))
    await act(async () => result.current.uploadInlineImage(new File(['c'], REMOVED_IMAGE.filename)))
}

afterEach(() => {
    mock.restore()
})

describe('useAttachments', () => {
    it('starts empty', () => {
        const { result } = renderAttachments()

        expect(result.current).toMatchObject({ attachments: [], inlineImages: [], isUploading: false })
    })

    it('keeps attachments and pictures of the body apart', async () => {
        const { result } = renderAttachments([PDF, USED_IMAGE])

        expect(await act(async () => result.current.uploadAttachment(new File(['a'], 'a.pdf')))).toEqual(PDF)
        expect(await act(async () => result.current.uploadInlineImage(new File(['b'], 'used.png')))).toEqual(USED_IMAGE)
        expect(result.current).toMatchObject({ attachments: [PDF], inlineImages: [USED_IMAGE], isUploading: false })
    })

    it('stays busy until every upload ends', async () => {
        const pending = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()]
        const answers = pending.values()
        stubHub(async () => answers.next().value?.promise ?? createErrorResponse(500, 'UPLOAD_FAILED', 'Upload failed'))
        const { result } = renderHook(() => useAttachments(), { wrapper: createMailWrapper() })

        const uploadBoth = () => ['a.pdf', 'b.pdf'].map((name) => result.current.uploadAttachment(new File([name], name)))
        let uploads: ReturnType<typeof uploadBoth> = []
        act(() => {
            uploads = uploadBoth()
        })
        await waitFor(() => expect(result.current.isUploading).toBe(true))

        await act(async () => {
            pending[0].resolve(createDataResponse(PDF))
            await uploads[0]
        })
        expect(result.current.isUploading).toBe(true)

        await act(async () => {
            pending[1].resolve(createDataResponse({ ...PDF, id: 9 }))
            await uploads[1]
        })
        expect(result.current.isUploading).toBe(false)
        expect(result.current.attachments.map(({ id }) => id)).toEqual([1, 9])
    })

    it('returns null and stops being busy when an upload fails', async () => {
        const { result } = renderAttachments()

        expect(await act(async () => result.current.uploadAttachment(new File(['a'], 'a.pdf')))).toBeNull()
        expect(result.current).toMatchObject({ attachments: [], isUploading: false })
    })

    it('deletes the file of a removed attachment once', async () => {
        const { result, listDeletedPaths } = renderAttachments([PDF])
        await act(async () => result.current.uploadAttachment(new File(['a'], 'a.pdf')))

        await act(async () => result.current.removeAttachment(PDF.id))
        await act(async () => result.current.cleanup())

        expect(result.current.attachments).toEqual([])
        expect(listDeletedPaths()).toEqual(['/api/mail/uploads/1'])
    })

    it('sends only the pictures that the body still shows', async () => {
        const { result } = renderAttachments([PDF, USED_IMAGE, REMOVED_IMAGE])
        await uploadAll(result)

        expect(result.current.getAllUploadIds()).toEqual([1, 2, 3])
        expect(result.current.getAllUploadIds(BODY_HTML)).toEqual([1, 2])
    })

    it('deletes every upload on cleanup', async () => {
        const { result, listDeletedPaths } = renderAttachments([PDF, USED_IMAGE, REMOVED_IMAGE])
        await uploadAll(result)

        await act(async () => result.current.cleanup())

        expect(result.current).toMatchObject({ attachments: [], inlineImages: [] })
        expect(listDeletedPaths()).toEqual(['/api/mail/uploads/1', '/api/mail/uploads/2', '/api/mail/uploads/3'])
    })

    it('keeps the pictures that the saved body still shows on cleanup', async () => {
        const { result, listDeletedPaths } = renderAttachments([PDF, USED_IMAGE, REMOVED_IMAGE])
        await uploadAll(result)

        await act(async () => result.current.cleanup({ keepInlineUsedIn: BODY_HTML }))

        expect(listDeletedPaths()).toEqual(['/api/mail/uploads/1', '/api/mail/uploads/3'])
    })
})
