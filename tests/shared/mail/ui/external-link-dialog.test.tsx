import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { ExternalLinkDialog } from '@shared/mail/ui/external-link-dialog'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const EXTERNAL_URL = 'https://example.com/docs?id=1'

const openWindow = spyOn(window, 'open')

const renderDialog = (url: string | null) => {
    const onClose = mock()
    render(<ExternalLinkDialog url={url} onClose={onClose} />, { wrapper: MailIntlWrapper })
    return onClose
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('ExternalLinkDialog', () => {
    beforeEach(() => {
        openWindow.mockReset()
        openWindow.mockImplementation(() => null)
    })
    afterAll(() => openWindow.mockRestore())

    test('주소가 없으면 닫혀 있다', () => {
        renderDialog(null)
        expect(screen.queryByRole('alertdialog')).toBeNull()
    })

    test('주소를 보이고 취소하면 열지 않는다', () => {
        const onClose = renderDialog(EXTERNAL_URL)
        expect(screen.getByRole('alertdialog', { name: 'Open external link' }).textContent).toContain(EXTERNAL_URL)

        press('Cancel')
        expect(onClose).toHaveBeenCalledTimes(1)
        expect(openWindow).not.toHaveBeenCalled()
    })

    test.each([EXTERNAL_URL, 'http://example.com', 'mailto:user@example.com', 'tel:+8210'])('열기를 누르면 새 탭으로 연다: %s', (url) => {
        const onClose = renderDialog(url)
        press('Open')
        expect(openWindow).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer')
        expect(onClose).toHaveBeenCalledTimes(1)
    })

    test.each(['javascript:alert(1)', 'data:text/html,hi', 'file:///etc/hosts', '/ko/mail/settings'])('열 수 없는 주소는 닫기만 한다: %s', (url) => {
        const onClose = renderDialog(url)
        press('Open')
        expect(openWindow).not.toHaveBeenCalled()
        expect(onClose).toHaveBeenCalledTimes(1)
    })
})
