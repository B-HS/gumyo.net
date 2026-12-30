import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createComposeWrapper } from '@tests/support/mail/compose-wrapper'
import { createMailboxUpload } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showError } = setUpFakeToast()

const { ReplyForm } = await import('@widgets/mail/compose-form/reply-form.client')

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

describe('ReplyForm', () => {
    it('reply 모드에서 To/Cc 입력과 답장 버튼을 렌더한다', () => {
        const { getByLabelText, getByText } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={mock()} />)
        expect(getByLabelText('To')).toBeDefined()
        expect(getByLabelText('Cc')).toBeDefined()
        expect(getByText('Reply')).toBeDefined()
    })

    it('forward 모드에서 전달 버튼을 렌더한다', () => {
        const { getByText } = renderWithProviders(<ReplyForm mode='forward' onSubmit={mock()} onCancel={mock()} />)
        expect(getByText('Forward')).toBeDefined()
    })

    it('전송 중이면 Sending...을 표시한다', () => {
        const { getByText } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={mock()} isSubmitting />)
        expect(getByText('Sending...')).toBeDefined()
    })

    it('취소 버튼이 onCancel을 호출한다', () => {
        const onCancel = mock()
        const { getByText } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={onCancel} />)
        fireEvent.click(getByText('Cancel'))
        expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it('Bcc 토글로 Bcc 필드를 연다', () => {
        const { queryByLabelText, getByText, queryByRole } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={mock()} />)
        expect(queryByLabelText('Bcc')).toBeNull()
        fireEvent.click(getByText('Bcc'))
        expect(queryByLabelText('Bcc')).not.toBeNull()
        expect(queryByRole('button', { name: 'Bcc' })).toBeNull()
    })

    it('첨부 추가 셀에 접근성 이름이 있고 숨은 다중 파일 선택을 연다', () => {
        const { getByRole, container } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={mock()} />)
        const fileInput = getAttachmentInput(container)
        const clickSpy = mock()
        fileInput.click = clickSpy

        fireEvent.click(getByRole('button', { name: 'Add attachment' }))

        expect(clickSpy).toHaveBeenCalledTimes(1)
    })

    it('답장 폼에는 초안 저장 상태 문구가 없다', () => {
        const { container } = renderWithProviders(<ReplyForm mode='reply' onSubmit={mock()} onCancel={mock()} />)
        expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('')
    })
})

describe('ReplyForm submit body', () => {
    it('전달은 서버가 원문을 붙이므로 HTML 문서가 아닌 본문 조각만 보낸다', () => {
        const onSubmit = mock()
        const { container } = renderWithProviders(
            <ReplyForm mode='forward' defaultTo={RECIPIENT} defaultBody='<p>FYI</p>' onSubmit={onSubmit} onCancel={mock()} />,
        )
        fireEvent.submit(getForm(container))

        expect(onSubmit).toHaveBeenCalledTimes(1)
        const { bodyHtml } = onSubmit.mock.calls[0][0]
        expect(bodyHtml).toBe('<p>FYI</p>')
        expect(bodyHtml).not.toContain('<html')
        expect(bodyHtml).not.toContain('<body')
    })

    it('답장은 인용을 붙여 완전한 HTML 문서로 보낸다', () => {
        const onSubmit = mock()
        const { container } = renderWithProviders(
            <ReplyForm
                mode='reply'
                defaultTo={RECIPIENT}
                defaultBody='<p>Thanks</p>'
                quotedHtml='<blockquote>original</blockquote>'
                onSubmit={onSubmit}
                onCancel={mock()}
            />,
        )
        fireEvent.submit(getForm(container))

        const { bodyHtml } = onSubmit.mock.calls[0][0]
        expect(bodyHtml).toStartWith('<!DOCTYPE html>')
        expect(bodyHtml).toContain('<p>Thanks</p><blockquote>original</blockquote>')
    })

    it('답장에서도 받는 사람이 비어 있으면 보내지 않는다', () => {
        const onSubmit = mock()
        const { container } = renderWithProviders(<ReplyForm mode='reply' defaultTo={[]} onSubmit={onSubmit} onCancel={mock()} />)
        fireEvent.submit(getForm(container))
        expect(onSubmit).not.toHaveBeenCalled()
    })

    it('폼 안의 다른 폼(링크 팝오버 등)에서 올라온 submit 으로는 보내지 않는다', () => {
        const onSubmit = mock()
        const { container } = renderWithProviders(<ReplyForm mode='reply' defaultTo={RECIPIENT} onSubmit={onSubmit} onCancel={mock()} />)
        const innerForm = document.createElement('form')
        getForm(container).appendChild(innerForm)
        fireEvent.submit(innerForm)
        expect(onSubmit).not.toHaveBeenCalled()
    })
})

describe('ReplyForm uploads', () => {
    const renderWithUpload = async (onCancel = mock()) => {
        const view = renderWithProviders(<ReplyForm mode='reply' defaultTo={RECIPIENT} onSubmit={mock()} onCancel={onCancel} />)
        await selectFiles(view.container, [createFile('big.zip', MAX_BYTES + 1), createFile('a.pdf', MAX_BYTES)])
        await view.findByText('a.pdf')
        return view
    }

    it('refuses a file over 25 MB and uploads the others', async () => {
        await renderWithUpload()

        expect(showError).toHaveBeenCalledTimes(1)
        expect(listCalls('POST')).toHaveLength(1)
    })

    it('deletes the uploads once when the reply is cancelled', async () => {
        const onCancel = mock()
        const { getByText, unmount } = await renderWithUpload(onCancel)

        await act(async () => fireEvent.click(getByText('Cancel')))
        await act(async () => unmount())

        expect(onCancel).toHaveBeenCalledTimes(1)
        expect(listCalls('DELETE')).toEqual(['/api/mail/uploads/7'])
    })

    it('deletes the uploads when the form goes away before sending', async () => {
        const { unmount } = await renderWithUpload()

        await act(async () => unmount())

        expect(listCalls('DELETE')).toEqual(['/api/mail/uploads/7'])
    })

    it('keeps the uploads of a sent reply', async () => {
        const { container, unmount } = await renderWithUpload()

        fireEvent.submit(getForm(container))
        await act(async () => unmount())

        expect(listCalls('DELETE')).toEqual([])
    })
})

describe('ReplyForm link popover', () => {
    it('does not send the reply when a link is entered', async () => {
        const onSubmit = mock()
        const view = renderWithProviders(<ReplyForm mode='reply' defaultTo={RECIPIENT} onSubmit={onSubmit} onCancel={mock()} />)

        await insertLinkWithEnter(view)

        expect(onSubmit).not.toHaveBeenCalled()
    })
})
