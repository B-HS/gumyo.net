import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

describe('MailLoadError', () => {
    test('기본 제목과 설명을 알림으로 보이고 다시 시도를 부른다', () => {
        const onRetry = mock()
        render(<MailLoadError onRetry={onRetry} />, { wrapper: MailIntlWrapper })
        const { textContent } = screen.getByRole('alert')

        expect(textContent).toContain("Couldn't load messages")
        expect(textContent).toContain('Something went wrong. Please try again.')
        expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()

        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    test('제목과 설명을 바꾸고 취소 버튼을 더한다', () => {
        const onCancel = mock()
        render(<MailLoadError title='Custom title' description='Custom description' onRetry={mock()} onCancel={onCancel} />, {
            wrapper: MailIntlWrapper,
        })

        expect(screen.getByRole('alert').textContent).toContain('Custom titleCustom description')
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(onCancel).toHaveBeenCalledTimes(1)
    })

    test('다시 시도하는 동안에는 눌러도 다시 부르지 않는다', () => {
        const onRetry = mock()
        render(<MailLoadError onRetry={onRetry} isRetrying />, { wrapper: MailIntlWrapper })
        const button = screen.getByRole('button', { name: /Retry/ })
        fireEvent.click(button)

        expect(button.getAttribute('aria-disabled')).toBe('true')
        expect(button.querySelector('[data-slot="spinner"]')).not.toBeNull()
        expect(onRetry).not.toHaveBeenCalled()
    })
})
