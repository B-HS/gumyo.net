import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { toast } from 'sonner'
import { ReceivedAttachments } from '@features/mail/received-attachments/received-attachments'
import { createMailboxAttachment } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

type ReceivedAttachmentsProps = ComponentProps<typeof ReceivedAttachments>

const OBJECT_URL = 'blob:attachment'
const RIGHT_TO_LEFT_OVERRIDE = String.fromCodePoint(0x202e)
const BODY_WITH_INLINE_IMAGE = '<p>hello</p><img src="cid:inline@x">'

const DOCUMENT = createMailboxAttachment({ id: 1, filename: 'doc.pdf', sizeBytes: 1024000 })
const PHOTO = createMailboxAttachment({ id: 2, filename: 'image.png', mimeType: 'image/png', sizeBytes: 512 })
const INLINE_IMAGE = createMailboxAttachment({ id: 3, filename: 'inline.jpg', mimeType: 'image/jpeg', isInline: true, contentId: 'inline@x' })

const createFetchAttachment = () => mock<ReceivedAttachmentsProps['fetchAttachment']>(async () => new Blob(['data'], { type: 'image/png' }))

const renderAttachments = (props: Partial<ReceivedAttachmentsProps> = {}) => {
    const fetchAttachment = createFetchAttachment()
    const { container } = render(
        <ReceivedAttachments
            attachments={[DOCUMENT, PHOTO, INLINE_IMAGE]}
            messageId={7}
            htmlContent={BODY_WITH_INLINE_IMAGE}
            fetchAttachment={fetchAttachment}
            {...props}
        />,
        { wrapper: MailIntlWrapper },
    )
    return { container, fetchAttachment }
}

const readCount = () => screen.getByRole('heading', { level: 3, name: /Attachments/ }).querySelector('span')?.textContent

const downloadNames: string[] = []
const showError = spyOn(toast, 'error')
const createObjectUrl = spyOn(URL, 'createObjectURL')
const revokeObjectUrl = spyOn(URL, 'revokeObjectURL')
const clickAnchor = spyOn(HTMLAnchorElement.prototype, 'click')

beforeEach(() => {
    downloadNames.length = 0
    showError.mockReset()
    createObjectUrl.mockReset().mockReturnValue(OBJECT_URL)
    revokeObjectUrl.mockReset().mockImplementation(() => undefined)
    clickAnchor.mockReset().mockImplementation(function (this: HTMLAnchorElement) {
        downloadNames.push(this.download)
    })
})

afterAll(() => {
    ;[showError, createObjectUrl, revokeObjectUrl, clickAnchor].forEach((spy) => spy.mockRestore())
})

describe('첨부 목록', () => {
    test('본문이 이미 보인 그림은 빼고 수와 크기를 보인다', () => {
        renderAttachments()
        expect(readCount()).toBe('2')
        expect(screen.getByText('1000.0 KB')).toBeDefined()
        expect(screen.getByText('512 B')).toBeDefined()
        expect(screen.queryByText('inline.jpg')).toBeNull()
    })

    test('본문이 쓰지 않은 인라인 첨부는 보인다', () => {
        renderAttachments({ attachments: [INLINE_IMAGE, { ...DOCUMENT, isInline: true }], htmlContent: '<p>no images</p>' })
        expect(readCount()).toBe('2')
        expect(screen.getByText('inline.jpg')).toBeDefined()
    })

    test.each([[[]], [[INLINE_IMAGE]]])('보일 첨부가 없으면 그리지 않는다', (attachments) => {
        expect(renderAttachments({ attachments }).container.innerHTML).toBe('')
    })

    test('이름과 크기를 모르면 문구로 알린다', () => {
        renderAttachments({ attachments: [{ ...DOCUMENT, filename: null, sizeBytes: null }] })
        expect(screen.getByText('Unnamed')).toBeDefined()
        expect(screen.getByText('Unknown size')).toBeDefined()
    })

    test('미리보기는 그림에만, 내려받기는 모두에 둔다', () => {
        renderAttachments()
        expect(screen.getAllByRole('button', { name: 'Preview' })).toHaveLength(1)
        expect(screen.getAllByRole('button', { name: 'Download' })).toHaveLength(2)
    })

    test.each([
        ['folder-1', 'https://storage.gumyo.net/storage?folder=folder-1'],
        [null, 'https://storage.gumyo.net/storage'],
    ])('보관함에 저장된 첨부에만 그 폴더(%p)를 여는 링크를 둔다', (assetFolderId, href) => {
        renderAttachments({ attachments: [{ ...DOCUMENT, assetId: 5, assetFolderId }, PHOTO] })
        expect(screen.getAllByRole('link').map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])).toEqual([
            ['Saved to your storage. Open the folder', href],
        ])
    })
})

describe('내려받기', () => {
    test('그림이 아닌 첨부를 누르면 제 이름으로 저장한다', async () => {
        const { fetchAttachment } = renderAttachments()
        fireEvent.click(screen.getByText('doc.pdf'))

        await waitFor(() => expect(downloadNames).toEqual(['doc.pdf']))
        expect(fetchAttachment.mock.calls[0]?.[0]).toEqual({ messageId: 7, attachmentId: 1 })
    })

    test('글자 방향을 뒤집는 문자를 이름에서 뺀다', async () => {
        renderAttachments({ attachments: [{ ...DOCUMENT, filename: `invoice${RIGHT_TO_LEFT_OVERRIDE}fdp.command` }] })
        fireEvent.click(screen.getByText('invoicefdp.command'))
        await waitFor(() => expect(downloadNames).toEqual(['invoicefdp.command']))
    })

    test('받는 동안 버튼을 막고 실패하면 알린다', async () => {
        const { promise, reject } = Promise.withResolvers<Blob>()
        renderAttachments({ attachments: [DOCUMENT], fetchAttachment: () => promise })
        const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Download' })
        fireEvent.click(button)
        expect(button.disabled).toBe(true)

        reject(new Error('failed'))
        await waitFor(() => expect(button.disabled).toBe(false))
        expect(showError).toHaveBeenCalledWith('Failed to download attachment')
        expect(downloadNames).toEqual([])
    })
})

describe('그림 미리보기', () => {
    test('그림을 누르면 창에 보이고 닫으면 해제한다', async () => {
        renderAttachments()
        fireEvent.click(screen.getByText('image.png'))

        const dialog = await screen.findByRole('dialog', { name: 'image.png' })
        await waitFor(() => expect(dialog.querySelector('img')?.getAttribute('src')).toBe(OBJECT_URL))

        fireEvent.click(screen.getByRole('button', { name: 'Close' }))
        await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
        expect(revokeObjectUrl).toHaveBeenCalledWith(OBJECT_URL)
    })

    test('받지 못하면 알리고 창을 닫는다', async () => {
        renderAttachments({ fetchAttachment: () => Promise.reject(new Error('failed')) })
        fireEvent.click(screen.getByRole('button', { name: 'Preview' }))

        await waitFor(() => expect(showError).toHaveBeenCalledWith('Failed to download attachment'))
        await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    })
})
