import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount, createMailboxDraft, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import type { ComposeDraftValues, ComposeFormProps } from '@widgets/mail/compose-form/compose-form.client'

const { showError, showSuccess } = setUpFakeToast()

let form: ComposeFormProps | null = null
const getForm = () => {
    if (!form) throw new Error('The form is missing')
    return form
}

mock.module('@widgets/mail/compose-form/compose-form.client', () => ({
    ComposeForm: (props: ComposeFormProps) => {
        form = props
        return null
    },
}))

const { ComposeDialog } = await import('@widgets/mail/compose-dialog/compose-dialog.client')

const DRAFT_ID = 55
const DRAFT_DETAIL = createMailboxMessageDetail({ id: DRAFT_ID, isDraft: true, subject: 'Draft subject', bodyHtml: '<p>saved draft</p>' })
const BASE_VALUES: ComposeDraftValues = { accountId: 1, to: [], cc: [], bcc: [], subject: '', bodyHtml: '' }
const SEND_PARAMS = { accountId: 1, to: [{ name: '', address: 'to@example.com' }], subject: 'Sending', bodyHtml: '<p>Hi</p>' }
const CLOSE_FAILURE_MESSAGE = 'Could not save the draft. Your latest changes may not be in Drafts.'

let calls: HubCall[] = []
let signature: string | null = null
const answerDetail = mock()
const answerSave = mock()
const answerSend = mock()

const listCalls = (method: string, path: string) => calls.filter((call) => call.method === method && call.path.startsWith(`/api/mail${path}`))

const renderDialog = async (draftMessageId?: number) => {
    const onOpenChange = mock()
    const createDialog = (props: { open: boolean; draftMessageId?: number }) => (
        <ComposeDialog onOpenChange={onOpenChange} defaultAccountId={1} {...props} />
    )
    const queryClient = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
    const view = render(createDialog({ open: true, draftMessageId }), { wrapper: createMailWrapper(queryClient) })
    await waitFor(() => expect(listCalls('GET', '/accounts')).toHaveLength(1))
    await act(async () => {})
    const show = async (props: { open: boolean; draftMessageId?: number }) => act(async () => view.rerender(createDialog(props)))
    return { ...view, onOpenChange, show }
}

const changeValues = (changes: Partial<ComposeDraftValues>) => act(() => getForm().onDraftValuesChange?.({ ...BASE_VALUES, ...changes }))

const typeSubject = (subject: string) => {
    changeValues({})
    changeValues({ subject })
}

const pressEscape = () =>
    act(async () => {
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    })

beforeEach(() => {
    form = null
    signature = 'Best,\nAlice'
    answerDetail.mockReset().mockImplementation(() => createDataResponse(DRAFT_DETAIL))
    answerSave.mockReset().mockImplementation(() => createDataResponse(createMailboxDraft({ id: 70 })))
    answerSend.mockReset().mockImplementation(() => createDataResponse({ messageId: '<sent@example.com>' }))
    calls = stubHub(({ method, path }) => {
        if (path.endsWith('/accounts')) {
            return createDataResponse([
                createMailboxAccount({ id: 1, signature }),
                createMailboxAccount({ id: 2, email: 'bob@example.com', signature: 'Cheers,\nBob' }),
            ])
        }
        if (method === 'GET') return answerDetail()
        if (method === 'DELETE') return createDataResponse({ deleted: true })
        return path.endsWith('/send') ? answerSend() : answerSave()
    })
})

afterEach(async () => {
    await act(async () => cleanup())
    mock.restore()
})

describe('ComposeDialog signature seeding', () => {
    it('seeds the signature block into a new message body', async () => {
        const { getByText } = await renderDialog()

        expect(getByText('New Message')).toBeDefined()
        expect(getForm().defaultValues?.body).toContain('-- <br>Best,<br>Alice')
    })

    it('does not seed a signature when the account has none', async () => {
        signature = null
        await renderDialog()

        expect(getForm().accounts).toHaveLength(2)
        expect(getForm().defaultValues).toBeUndefined()
    })

    it('lets the form look up the signature of the account the user switches to', async () => {
        await renderDialog()

        expect(getForm().resolveSignatureHtml?.(2)).toContain('-- <br>Cheers,<br>Bob')
        expect(getForm().resolveSignatureHtml?.(1)).toBe(getForm().defaultValues?.body ?? '')
    })
})

describe('ComposeDialog draft resume', () => {
    it('prefills the saved draft content and does not add a signature', async () => {
        const { getByText } = await renderDialog(DRAFT_ID)

        expect(getByText('Edit draft')).toBeDefined()
        expect(getForm().defaultValues).toMatchObject({ subject: 'Draft subject', body: '<p>saved draft</p>' })
        expect(getForm().resolveSignatureHtml).toBeUndefined()
    })

    it('waits for a fresh fetch instead of mounting the form from a cached draft', async () => {
        const { show, getByRole } = await renderDialog(DRAFT_ID)
        await show({ open: false })
        form = null
        const { promise, resolve } = Promise.withResolvers<Response>()
        answerDetail.mockImplementation(() => promise)
        await show({ open: true, draftMessageId: DRAFT_ID })

        expect(form).toBeNull()
        expect(getByRole('status', { name: 'Loading...' })).toBeDefined()

        await act(async () => resolve(createDataResponse({ ...DRAFT_DETAIL, subject: 'Newer subject' })))
        await waitFor(() => expect(getForm().defaultValues?.subject).toBe('Newer subject'))
    })

    it('shows an error with retry instead of an endless skeleton when the draft fails to load', async () => {
        answerDetail.mockImplementation(() => createErrorResponse(404, 'NOT_FOUND', 'fail'))
        const { findByText, getByRole, queryByRole } = await renderDialog(DRAFT_ID)

        expect(await findByText("Couldn't load this draft")).toBeDefined()
        expect(form).toBeNull()
        expect(queryByRole('status', { name: 'Loading...' })).toBeNull()

        answerDetail.mockImplementation(() => createDataResponse(DRAFT_DETAIL))
        await act(async () => fireEvent.click(getByRole('button', { name: 'Retry' })))
        await waitFor(() => expect(getForm().defaultValues?.subject).toBe('Draft subject'))
    })

    it('does not load a reopened draft until the save started by closing has finished', async () => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        answerSave.mockImplementationOnce(() => promise)
        const { show } = await renderDialog()
        typeSubject('Typed')
        await pressEscape()
        await show({ open: false })
        form = null
        await show({ open: true, draftMessageId: DRAFT_ID })

        expect(listCalls('GET', '/messages')).toHaveLength(0)
        expect(form).toBeNull()

        await act(async () => resolve(createDataResponse(createMailboxDraft({ id: 70 }))))
        await waitFor(() => expect(getForm().defaultValues?.subject).toBe('Draft subject'))
    })
})

describe('ComposeDialog closing', () => {
    it('tells the user when the draft could not be saved on close', async () => {
        answerSave.mockImplementation(() => createErrorResponse(500, 'X', 'fail'))
        await renderDialog()
        typeSubject('Unsaved')
        await pressEscape()

        await waitFor(() => expect(showError).toHaveBeenCalledWith(CLOSE_FAILURE_MESSAGE))
    })

    it('does not create a draft when a new message is closed after only switching the sending account', async () => {
        await renderDialog()
        const signatureOf = getForm().resolveSignatureHtml ?? (() => '')
        changeValues({ bodyHtml: signatureOf(1) })
        changeValues({ accountId: 2, bodyHtml: signatureOf(2) })
        await pressEscape()

        expect(answerSave).not.toHaveBeenCalled()
        expect(showError).not.toHaveBeenCalled()
    })

    it('saves the draft and cleans up uploads when closed from the header close cell', async () => {
        const cleanUpUploads = mock()
        const { getByRole, onOpenChange } = await renderDialog()
        typeSubject('Typed')
        act(() => getForm().onCleanup?.(cleanUpUploads))
        await act(async () => fireEvent.click(getByRole('button', { name: 'Close' })))

        expect(onOpenChange).toHaveBeenCalledWith(false)
        expect(cleanUpUploads).toHaveBeenCalledTimes(1)
        expect(listCalls('POST', '/drafts').map(({ body }) => body)).toMatchObject([{ subject: 'Typed' }])
        expect(showError).not.toHaveBeenCalled()
    })
})

describe('ComposeDialog uploads on close', () => {
    it.each([
        { name: 'keeps the pictures of a saved draft', answer: () => createDataResponse(createMailboxDraft({ id: 70 })), hasDraft: true },
        { name: 'gives up the pictures when the draft was refused', answer: () => createErrorResponse(400, 'X', 'fail'), hasDraft: false },
        { name: 'keeps the pictures when the draft may be stored all the same', answer: () => createErrorResponse(500, 'X', 'fail'), hasDraft: true },
    ])('$name', async ({ answer, hasDraft }) => {
        const cleanUpUploads = mock()
        answerSave.mockImplementation(answer)
        await renderDialog()
        typeSubject('Typed')
        act(() => getForm().onCleanup?.(cleanUpUploads))
        await pressEscape()

        await waitFor(() => expect(cleanUpUploads.mock.calls).toEqual([[{ hasDraft }]]))
    })
})

describe('ComposeDialog closing while the message is being sent', () => {
    const startSending = async () => {
        const response = Promise.withResolvers<Response>()
        answerSend.mockImplementationOnce(() => response.promise)
        const view = await renderDialog()
        typeSubject('Sending')
        await act(async () => getForm().onSubmit(SEND_PARAMS))
        return { ...view, finishSend: (answer: Response) => act(async () => response.resolve(answer)) }
    }

    it('keeps the uploads and deletes the draft once the message is sent', async () => {
        const cleanUpUploads = mock()
        const { finishSend, show } = await startSending()
        act(() => getForm().onCleanup?.(cleanUpUploads))
        await pressEscape()
        await show({ open: false })
        await finishSend(createDataResponse({ messageId: '<sent@example.com>' }))

        await waitFor(() => expect(listCalls('DELETE', '/drafts/70')).toHaveLength(1))
        expect(cleanUpUploads).not.toHaveBeenCalled()
        expect(showSuccess).toHaveBeenCalledTimes(1)
    })

    it('leaves a message opened meanwhile on screen when the earlier one is sent', async () => {
        const { finishSend, onOpenChange, show } = await startSending()
        await pressEscape()
        await show({ open: false })
        await show({ open: true })
        onOpenChange.mockClear()
        await finishSend(createDataResponse({ messageId: '<sent@example.com>' }))

        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        expect(onOpenChange).not.toHaveBeenCalled()
    })

    it('cleans up uploads when the dialog is closed after a failed send', async () => {
        const cleanUpUploads = mock()
        const { finishSend } = await startSending()
        await finishSend(createErrorResponse(500, 'X', 'fail'))
        await waitFor(() => expect(getForm().isSubmitting).toBe(false))
        act(() => getForm().onCleanup?.(cleanUpUploads))
        await pressEscape()

        expect(cleanUpUploads).toHaveBeenCalledTimes(1)
    })
})
