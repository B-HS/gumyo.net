import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createComposeWrapper } from '@tests/support/mail/compose-wrapper'
import { createMailboxAccount, createMailboxUpload } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showError } = setUpFakeToast()

const { ComposeForm } = await import('@widgets/mail/compose-form/compose-form.client')

const PDF = createMailboxUpload({ id: 7, filename: 'a.pdf' })
const MAX_BYTES = 25 * 1024 * 1024
const RECIPIENT = [{ name: '', address: 'to@example.com' }]
let calls: HubCall[] = []

const listCalls = (method: string) => calls.filter((call) => call.method === method).map(({ path }) => path)

const renderWithProviders = (ui: ReactElement) => render(ui, { wrapper: createComposeWrapper() })

const getForm = (container: HTMLElement) => {
    const form = container.querySelector('form')
    if (!form) throw new Error('The form is missing')
    return form
}

const getAttachmentInput = (container: HTMLElement) => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"][multiple]')
    if (!input) throw new Error('The file input is missing')
    return input
}

const createFile = (name: string, size: number) => Object.defineProperty(new File(['a'], name), 'size', { value: size })

const selectFiles = (container: HTMLElement, files: File[]) => act(async () => fireEvent.change(getAttachmentInput(container), { target: { files } }))

const insertLinkWithEnter = async ({ findByRole }: ReturnType<typeof render>) => {
    fireEvent.click(await findByRole('button', { name: 'Link' }))
    const urlInput = await findByRole('textbox', { name: 'Link address' })
    fireEvent.change(urlInput, { target: { value: 'https://example.com' } })
    fireEvent.keyDown(urlInput, { key: 'Enter' })
    await waitFor(() => expect(document.querySelector('.tiptap-editor a')?.getAttribute('href')).toBe('https://example.com'))
}

beforeEach(() => {
    calls = stubHub(({ method, path }) => {
        if (method === 'POST') return createDataResponse(PDF)
        return createDataResponse(path.endsWith('/senders') ? [] : { deleted: true })
    })
})

afterEach(async () => {
    await act(async () => cleanup())
    mock.restore()
})

const mockAccounts = [createMailboxAccount()]

const typeInto = (input: HTMLElement, value: string) => {
    fireEvent.focusIn(input)
    fireEvent.change(input, { target: { value } })
    fireEvent.keyUp(input)
}

describe('ComposeForm', () => {
    it('should render form fields', () => {
        const { getByLabelText, getByText } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />)
        expect(getByLabelText('From')).toBeDefined()
        expect(getByLabelText('To')).toBeDefined()
        expect(getByLabelText('Cc')).toBeDefined()
        expect(getByLabelText('Subject')).toBeDefined()
        expect(getByText('Send')).toBeDefined()
    })

    it('should render with default values', () => {
        const { getByLabelText } = renderWithProviders(
            <ComposeForm
                onSubmit={mock()}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{
                    to: [{ name: 'Test', address: 'test@example.com' }],
                    subject: 'Re: Test',
                    body: 'Original message',
                }}
            />,
        )
        expect(getByLabelText('Subject')).toHaveProperty('value', 'Re: Test')
    })

    it('should show Sending... when submitting', () => {
        const { getByText } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} isSubmitting />)
        expect(getByText('Sending...')).toBeDefined()
    })

    it('should render Send button that submits form', () => {
        const onSubmit = mock()
        const { getByText } = renderWithProviders(<ComposeForm onSubmit={onSubmit} accounts={mockAccounts} defaultAccountId={1} />)
        const sendButton = getByText('Send')
        expect(sendButton).toBeDefined()
        expect(sendButton.tagName.toLowerCase()).toBe('button')
        expect(sendButton.getAttribute('type')).toBe('submit')
    })

    it('disables Send until there is a recipient', () => {
        const { getByRole, rerender } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />)
        expect(getByRole('button', { name: 'Send' }).hasAttribute('disabled')).toBe(true)

        rerender(
            <ComposeForm
                onSubmit={mock()}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ to: [{ name: '', address: 'to@example.com' }] }}
                key='filled'
            />,
        )
        expect(getByRole('button', { name: 'Send' }).hasAttribute('disabled')).toBe(false)
    })
})

describe('ComposeForm sending account', () => {
    it('disables the sending account picker when there is only one account', () => {
        const { getByLabelText } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />)
        expect(getByLabelText('From').hasAttribute('disabled')).toBe(true)
    })

    it('lets the user pick a sending account when there are several', () => {
        const accounts = [createMailboxAccount({ id: 1, email: 'a@example.com' }), createMailboxAccount({ id: 2, email: 'b@example.com' })]
        const { getByLabelText } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={accounts} defaultAccountId={1} />)
        const trigger = getByLabelText('From')
        expect(trigger.getAttribute('role')).toBe('combobox')
        expect(trigger.hasAttribute('disabled')).toBe(false)
    })
})

describe('ComposeForm action bar', () => {
    it('announces the draft save status in a polite live region', () => {
        const { container, rerender } = renderWithProviders(
            <ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} draftStatus='idle' />,
        )
        const liveRegion = container.querySelector('[aria-live="polite"]')
        expect(liveRegion?.textContent).toBe('')

        rerender(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} draftStatus='saving' />)
        expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('Saving…')

        rerender(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} draftStatus='saved' />)
        expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('Saved')

        rerender(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} draftStatus='error' />)
        expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('Save failed')
    })

    it('opens the hidden multi-file picker from the named attachment cell', () => {
        const { getByRole, container } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />)
        const fileInput = getAttachmentInput(container)
        const clickSpy = mock()
        fileInput.click = clickSpy

        fireEvent.click(getByRole('button', { name: 'Add attachment' }))

        expect(clickSpy).toHaveBeenCalledTimes(1)
    })
})

describe('ComposeForm editor toolbar', () => {
    it('renders a named formatting toolbar whose cells have accessible names', async () => {
        const { findByRole, getByRole } = renderWithProviders(<ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />)

        const toolbar = await findByRole('toolbar', { name: 'Formatting' })
        const cellNames = Array.from(toolbar.querySelectorAll('button')).map((button) => button.getAttribute('aria-label'))
        expect(cellNames).toEqual([
            'Undo',
            'Redo',
            'Bold',
            'Italic',
            'Underline',
            'Strikethrough',
            'Text color',
            'Align left',
            'Align center',
            'Align right',
            'Bullet List',
            'Ordered List',
            'Blockquote',
            'Horizontal rule',
            'Remove link',
            'Link',
            'Image',
        ])
        expect(getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('false')
        expect(getByRole('button', { name: 'Undo' }).hasAttribute('aria-pressed')).toBe(false)
        expect(getByRole('button', { name: 'Undo' }).hasAttribute('disabled')).toBe(true)
    })
})

describe('ComposeForm BCC', () => {
    it('Bcc 필드는 기본적으로 접혀 있고 토글로 열 수 있다', () => {
        const { queryByLabelText, getByText, queryByRole } = renderWithProviders(
            <ComposeForm onSubmit={mock()} accounts={mockAccounts} defaultAccountId={1} />,
        )
        expect(queryByLabelText('Bcc')).toBeNull()
        fireEvent.click(getByText('Bcc'))
        expect(queryByLabelText('Bcc')).not.toBeNull()
        expect(queryByRole('button', { name: 'Bcc' })).toBeNull()
    })

    it('bcc 기본값이 있으면 Bcc 필드가 펼쳐진 채로 렌더된다', () => {
        const { getByLabelText } = renderWithProviders(
            <ComposeForm
                onSubmit={mock()}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ bcc: [{ name: '', address: 'secret@example.com' }] }}
            />,
        )
        expect(getByLabelText('Bcc')).toBeDefined()
    })

    it('submit 파라미터에 bcc가 포함된다', () => {
        const onSubmit = mock()
        const { getByText } = renderWithProviders(
            <ComposeForm
                onSubmit={onSubmit}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ to: [{ name: '', address: 'to@example.com' }], subject: 'Hi', bcc: [{ name: '', address: 'secret@example.com' }] }}
            />,
        )
        fireEvent.click(getByText('Send'))
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit.mock.calls[0][0].bcc).toEqual([{ name: '', address: 'secret@example.com' }])
    })

    it('받는 사람 칸에 고치지 않은 주소 텍스트가 남아 있으면 발송하지 않는다', () => {
        const onSubmit = mock()
        const { getByLabelText, getByText } = renderWithProviders(
            <ComposeForm
                onSubmit={onSubmit}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ to: [{ name: '', address: 'to@example.com' }], subject: 'Hi' }}
            />,
        )
        const ccInput = getByLabelText('Cc')
        typeInto(ccInput, 'kim@example.com.')
        fireEvent.keyDown(ccInput, { key: 'Enter' })
        expect(ccInput.getAttribute('aria-invalid')).toBe('true')

        fireEvent.click(getByText('Send'))
        expect(onSubmit).not.toHaveBeenCalled()
        expect(showError).toHaveBeenCalledTimes(1)
    })

    it('bcc가 없으면 submit 파라미터의 bcc는 undefined다', () => {
        const onSubmit = mock()
        const { getByText } = renderWithProviders(
            <ComposeForm
                onSubmit={onSubmit}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ to: [{ name: '', address: 'to@example.com' }], subject: 'Hi' }}
            />,
        )
        fireEvent.click(getByText('Send'))
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit.mock.calls[0][0].bcc).toBeUndefined()
    })
})

describe('ComposeForm sending account signature', () => {
    const accounts = [createMailboxAccount({ id: 1, email: 'a@example.com' }), createMailboxAccount({ id: 2, email: 'b@example.com' })]
    const SIGNATURES: Record<number, string> = { 1: '<p>-- <br>Alice</p>', 2: '<p>-- <br>Bob</p>' }
    const resolveSignatureHtml = (accountId: number) => SIGNATURES[accountId] ?? ''

    const switchAccount = async (container: HTMLElement, accountId: number) => {
        await waitFor(() => expect(container.querySelector(`select option[value="${accountId}"]`)).not.toBeNull())
        const select = container.querySelector('select')
        if (!select) throw new Error('The account select is missing')
        fireEvent.change(select, { target: { value: String(accountId) } })
    }

    it('replaces an untouched signature with the new account signature', async () => {
        const onDraftValuesChange = mock()
        const { container } = renderWithProviders(
            <ComposeForm
                onSubmit={mock()}
                accounts={accounts}
                defaultAccountId={1}
                defaultValues={{ body: SIGNATURES[1] }}
                resolveSignatureHtml={resolveSignatureHtml}
                onDraftValuesChange={onDraftValuesChange}
            />,
        )

        await switchAccount(container, 2)

        await waitFor(() => expect(onDraftValuesChange.mock.calls.at(-1)?.[0]).toMatchObject({ accountId: 2, bodyHtml: SIGNATURES[2] }))
        await waitFor(() => expect(container.querySelector('.tiptap-editor')?.textContent).toContain('Bob'))
        expect(container.querySelector('.tiptap-editor')?.textContent).not.toContain('Alice')
    })

    it('keeps the body when the user already edited it', async () => {
        const onDraftValuesChange = mock()
        const { container } = renderWithProviders(
            <ComposeForm
                onSubmit={mock()}
                accounts={accounts}
                defaultAccountId={1}
                defaultValues={{ body: '<p>my text</p>' }}
                resolveSignatureHtml={resolveSignatureHtml}
                onDraftValuesChange={onDraftValuesChange}
            />,
        )

        await switchAccount(container, 2)

        await waitFor(() => expect(onDraftValuesChange.mock.calls.at(-1)?.[0]).toMatchObject({ accountId: 2, bodyHtml: '<p>my text</p>' }))
    })
})

describe('ComposeForm attachments', () => {
    const renderFilled = (onSubmit = mock(), onCleanup = mock()) => ({
        onSubmit,
        onCleanup,
        ...renderWithProviders(
            <ComposeForm
                onSubmit={onSubmit}
                onCleanup={onCleanup}
                accounts={mockAccounts}
                defaultAccountId={1}
                defaultValues={{ to: RECIPIENT, subject: 'Hi', body: '<p>text</p>' }}
            />,
        ),
    })

    it('refuses a file over 25 MB, uploads the others and sends their ids', async () => {
        const { container, onSubmit, findByText } = renderFilled()

        await selectFiles(container, [createFile('big.zip', MAX_BYTES + 1), createFile('a.pdf', MAX_BYTES)])
        await findByText('a.pdf')

        expect(showError).toHaveBeenCalledTimes(1)
        expect(listCalls('POST')).toHaveLength(1)
        fireEvent.submit(getForm(container))
        expect(onSubmit.mock.calls[0][0]).toMatchObject({ accountId: 1, to: RECIPIENT, subject: 'Hi', attachmentIds: [PDF.id] })
        expect(onSubmit.mock.calls[0][0].bodyHtml).toStartWith('<!DOCTYPE html>')
    })

    it('refuses a file that runs as a program before anything is sent', async () => {
        const quota = { used: 0, total: 1, remaining: 1, limits: { maxFileBytes: 1, blockedExtensions: ['jar'] } }
        mock.restore()
        calls = stubHub(({ method, path }) => createDataResponse(path === '/api/drive/quota' ? quota : method === 'POST' ? PDF : []))
        const { container, findByText } = renderFilled()
        await waitFor(() => expect(listCalls('GET')).toContain('/api/drive/quota'))

        await selectFiles(container, [createFile('Setup.JAR', 1), createFile('a.pdf', 1)])
        await findByText('a.pdf')
        expect(showError.mock.calls).toEqual([['Setup.JAR: this kind of file cannot be attached for security reasons']])
        expect(listCalls('POST')).toHaveLength(1)
    })

    it('hands over a cleanup that keeps the pictures the body still shows', async () => {
        const image = createMailboxUpload({ id: 8, filename: 'used.png', url: 'https://files.example.com/used.png', isInline: true })
        const uploads = [PDF, image].values()
        mock.restore()
        calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? uploads.next().value : []))
        const { container, onCleanup, findByText, findByRole } = renderFilled()
        await findByRole('toolbar', { name: 'Formatting' })
        await selectFiles(container, [createFile('a.pdf', 1)])
        await findByText('a.pdf')

        const imageInput = container.querySelector('input[type="file"]:not([multiple])')
        if (!imageInput) throw new Error('The picture input is missing')
        await act(async () => fireEvent.change(imageInput, { target: { files: [new File(['b'], 'used.png', { type: 'image/png' })] } }))
        await waitFor(() => expect(container.querySelector('.tiptap-editor img[src]')).not.toBeNull())
        const cleanUp = onCleanup.mock.calls.at(-1)?.[0]
        await act(async () => cleanUp())
        expect(listCalls('DELETE')).toEqual(['/api/mail/uploads/7'])
    })

    it('hands over a cleanup that deletes the pictures too when no draft keeps them', async () => {
        const image = createMailboxUpload({ id: 8, filename: 'used.png', url: 'https://files.example.com/used.png', isInline: true })
        mock.restore()
        calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? image : []))
        const { container, onCleanup, findByRole } = renderFilled()
        await findByRole('toolbar', { name: 'Formatting' })
        const imageInput = container.querySelector('input[type="file"]:not([multiple])')
        if (!imageInput) throw new Error('The picture input is missing')
        await act(async () => fireEvent.change(imageInput, { target: { files: [new File(['b'], 'used.png', { type: 'image/png' })] } }))
        await waitFor(() => expect(container.querySelector('.tiptap-editor img[src]')).not.toBeNull())

        await act(async () => onCleanup.mock.calls.at(-1)?.[0]({ hasDraft: false }))

        expect(listCalls('DELETE')).toEqual(['/api/mail/uploads/8'])
    })
})

describe('ComposeForm link popover', () => {
    it('does not send the message when a link is entered', async () => {
        const onSubmit = mock()
        const view = renderWithProviders(
            <ComposeForm onSubmit={onSubmit} accounts={mockAccounts} defaultAccountId={1} defaultValues={{ to: RECIPIENT, subject: 'Hi' }} />,
        )

        await insertLinkWithEnter(view)

        expect(onSubmit).not.toHaveBeenCalled()
    })
})
