import { afterAll, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { MessageBody } from '@features/mail/message-body/message-body'
import { UNOPENABLE_LINK_URL } from '@shared/mail/lib/sanitize-mail-html'
import { createMailboxAttachment } from '@tests/support/mail/create-mailbox-data'
import '@tests/support/mail/dom-purify'
import { installMailFrameLayout } from '@tests/support/mail/mail-frame'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

type MessageBodyProps = ComponentProps<typeof MessageBody>

const INLINE_IMAGE_OBJECT_URL = 'blob:inline-logo'
const REMOTE_IMAGE_URL = 'https://example.com/a.png'
const EXTERNAL_URL = 'https://example.com/path'
const DARK_FOREGROUND = 'oklch(0.961 0 0)'
const LIGHT_FOREGROUND = 'oklch(0.145 0 0)'
const LOGO = createMailboxAttachment({ id: 7, filename: 'logo.png', mimeType: 'image/png', isInline: true, contentId: 'logo@x' })

const ATTACHMENTS = [LOGO, createMailboxAttachment({ id: 8 })]

const createFetchAttachment = () => mock<MessageBodyProps['fetchAttachment']>(async () => new Blob(['png'], { type: 'image/png' }))

const renderBody = (props: Partial<MessageBodyProps> = {}) =>
    render(
        <MessageBody
            htmlContent={null}
            textContent={null}
            attachments={ATTACHMENTS}
            messageId={3}
            fetchAttachment={createFetchAttachment()}
            {...props}
        />,
        { wrapper: MailIntlWrapper },
    )

const getFrameDocument = (container: HTMLElement) => {
    const doc = container.querySelector('iframe')?.contentDocument
    if (!doc) throw new Error('본문 프레임이 없다')
    return doc
}

const getFrameElement = (doc: Document, selector: string) => {
    const element = doc.querySelector<HTMLElement>(selector)
    if (!element) throw new Error(`본문에 ${selector} 가 없다`)
    return element
}

const pressAuxiliaryButton = (element: Element, button: number) =>
    fireEvent(element, new MouseEvent('auxclick', { bubbles: true, cancelable: true, button }))

installMailFrameLayout()

describe('본문의 종류', () => {
    test('HTML 이 없으면 글 본문을 보인다', () => {
        const { container } = renderBody({ textContent: 'Plain text content' })
        expect(screen.getByText('Plain text content').tagName).toBe('PRE')
        expect(container.querySelector('iframe')).toBeNull()
    })

    test('본문이 없으면 없다고 알린다', () => {
        renderBody()
        expect(screen.getByText('No content available')).toBeDefined()
    })

    test('HTML 은 스크립트를 막은 프레임에 정화해서 쓴다', () => {
        const { container } = renderBody({ htmlContent: '<p id="text" onclick="alert(1)">hi</p><script>alert(1)</script>' })
        const frame = screen.getByTitle('Body')
        const doc = getFrameDocument(container)

        expect(frame.getAttribute('sandbox')).toBe('allow-same-origin')
        expect(frame.closest('[data-mail-body]')).not.toBeNull()
        expect(getFrameElement(doc, '#text').hasAttribute('onclick')).toBe(false)
        expect(doc.querySelector('script')).toBeNull()
    })
})

describe('본문 안의 그림', () => {
    test('cid 그림을 한 번만 받아 채우고 닫을 때 해제한다. 외부 그림은 바로 보인다', async () => {
        const createObjectUrl = spyOn(URL, 'createObjectURL').mockReturnValue(INLINE_IMAGE_OBJECT_URL)
        const revokeObjectUrl = spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
        const fetchAttachment = createFetchAttachment()

        try {
            const { container, unmount } = renderBody({
                htmlContent: `<img id="first" src="cid:logo@x"><img id="second" src="cid:logo@x"><img id="remote" src="${REMOTE_IMAGE_URL}">`,
                fetchAttachment,
            })
            const doc = getFrameDocument(container)

            await waitFor(() => expect(getFrameElement(doc, '#second').getAttribute('src')).toBe(INLINE_IMAGE_OBJECT_URL))
            expect(getFrameElement(doc, '#first').getAttribute('src')).toBe(INLINE_IMAGE_OBJECT_URL)
            expect(getFrameElement(doc, '#remote').getAttribute('src')).toBe(REMOTE_IMAGE_URL)
            expect(fetchAttachment).toHaveBeenCalledTimes(1)
            expect(fetchAttachment.mock.calls[0]?.[0]).toEqual({ messageId: 3, attachmentId: 7 })

            unmount()
            expect(revokeObjectUrl).toHaveBeenCalledWith(INLINE_IMAGE_OBJECT_URL)
        } finally {
            createObjectUrl.mockRestore()
            revokeObjectUrl.mockRestore()
        }
    })

    test('받기 전까지 cid 주소를 src 에 두지 않고 닫으면 요청을 멈춘다', () => {
        const fetchAttachment = mock<MessageBodyProps['fetchAttachment']>(() => new Promise(() => undefined))
        const { container, unmount } = renderBody({ htmlContent: '<img id="inline" src="cid:logo@x">', fetchAttachment })
        const image = getFrameElement(getFrameDocument(container), '#inline')

        expect(image.getAttribute('data-cid-src')).toBe('cid:logo@x')
        expect(image.hasAttribute('src')).toBe(false)

        unmount()
        expect(fetchAttachment.mock.calls[0]?.[1]?.aborted).toBe(true)
    })
})

describe('프레임의 모양', () => {
    const root = document.documentElement

    beforeAll(() => {
        root.style.setProperty('--sp-foreground', DARK_FOREGROUND)
        root.setAttribute('data-theme', 'dark')
    })
    afterAll(() => {
        root.style.removeProperty('--sp-foreground')
        root.removeAttribute('data-theme')
    })

    test('테마가 바뀌면 문서를 다시 쓰지 않고 토큰만 바꾼다', async () => {
        const { container } = renderBody({ htmlContent: '<p id="text">hi</p>' })
        const doc = getFrameDocument(container)
        const text = getFrameElement(doc, '#text')
        const readThemeRule = () => doc.head.querySelector('style:last-of-type')?.textContent
        expect(readThemeRule()).toContain(`--sp-foreground: ${DARK_FOREGROUND};`)

        root.style.setProperty('--sp-foreground', LIGHT_FOREGROUND)
        root.setAttribute('data-theme', 'light')

        await waitFor(() => expect(readThemeRule()).toContain(`--sp-foreground: ${LIGHT_FOREGROUND};`))
        expect(getFrameElement(doc, '#text') === text).toBe(true)
    })

    test('인용문은 접힌 채 시작하고 누르거나 Enter 와 Space 로 펼치고 접는다', () => {
        const { container } = renderBody({ htmlContent: '<p>reply</p><blockquote id="quote">original</blockquote>' })
        const doc = getFrameDocument(container)
        const quote = getFrameElement(doc, '#quote')
        const toggle = getFrameElement(doc, '[data-quote-toggle]')
        const readState = () => [quote.style.display, toggle.getAttribute('aria-expanded')]

        expect(['role', 'tabindex', 'aria-label'].map((name) => toggle.getAttribute(name))).toEqual(['button', '0', 'Quoted text'])
        expect(readState()).toEqual(['none', 'false'])

        fireEvent.keyDown(toggle, { key: 'Enter' })
        expect(readState()).toEqual(['', 'true'])
        fireEvent.keyDown(toggle, { key: ' ' })
        expect(readState()).toEqual(['none', 'false'])
        fireEvent.keyDown(toggle, { key: 'a' })
        expect(readState()).toEqual(['none', 'false'])
        fireEvent.click(toggle)
        expect(readState()).toEqual(['', 'true'])
    })
})

describe('본문의 링크', () => {
    test('확인 창에서 열기를 눌러야 새 탭으로 연다', async () => {
        const openWindow = spyOn(window, 'open').mockImplementation(() => null)
        try {
            const { container } = renderBody({ htmlContent: `<a id="link" href="${EXTERNAL_URL}">external</a>` })
            expect(fireEvent.click(getFrameElement(getFrameDocument(container), '#link'))).toBe(false)

            expect((await screen.findByRole('alertdialog')).textContent).toContain(EXTERNAL_URL)
            expect(openWindow).not.toHaveBeenCalled()

            fireEvent.click(screen.getByRole('button', { name: 'Open' }))
            expect(openWindow).toHaveBeenCalledWith(EXTERNAL_URL, '_blank', 'noopener,noreferrer')
            await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
        } finally {
            openWindow.mockRestore()
        }
    })

    test.each([
        ['링크 안의 글자', `<a href="${EXTERNAL_URL}"><b id="link">external</b></a>`, 'click', 0],
        ['그림 지도', `<map name="m"><area id="link" href="${EXTERNAL_URL}"></map>`, 'click', 0],
        ['SVG 링크', `<svg><a xlink:href="${EXTERNAL_URL}"><text id="link">svg</text></a></svg>`, 'click', 0],
        ['가운데 버튼', `<a id="link" href="${EXTERNAL_URL}">external</a>`, 'auxclick', 1],
    ])('확인 창을 건너뛰지 못한다: %s', async (_, markup, eventType, button) => {
        const { container } = renderBody({ htmlContent: `<p>hi</p>${markup}` })
        const link = getFrameElement(getFrameDocument(container), '#link')

        expect(fireEvent(link, new MouseEvent(eventType, { bubbles: true, cancelable: true, button }))).toBe(false)
        expect((await screen.findByRole('alertdialog')).textContent).toContain(EXTERNAL_URL)
    })

    test('상대 주소는 앱 화면도 확인 창도 열지 않는다', () => {
        const { container } = renderBody({ htmlContent: '<p>hi</p><a id="link" href="/ko/mail/settings">settings</a>' })
        const link = getFrameElement(getFrameDocument(container), '#link')

        expect(link.getAttribute('href')).toBe(UNOPENABLE_LINK_URL)
        expect([fireEvent.click(link), pressAuxiliaryButton(link, 1)]).toEqual([false, false])
        expect(screen.queryByRole('alertdialog')).toBeNull()
    })
})
