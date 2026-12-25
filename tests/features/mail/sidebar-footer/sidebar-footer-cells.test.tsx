import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SidebarFooterCells } from '@features/mail/sidebar-footer/sidebar-footer-cells'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

type FooterProps = ComponentProps<typeof SidebarFooterCells>

const renderFooter = (overrides: Partial<FooterProps> = {}) => {
    const props: FooterProps = {
        isCollapsed: false,
        isReordering: false,
        onReorderingChange: mock(),
        canReorder: true,
        ...overrides,
    }
    const view = render(
        <MailIntlWrapper>
            <TooltipProvider>
                <SidebarFooterCells {...props} />
            </TooltipProvider>
        </MailIntlWrapper>,
    )
    return { ...view, props }
}

describe('SidebarFooterCells', () => {
    test('단축키 안내, 계정 추가 링크, 순서 편집 토글을 한 줄에 둔다', () => {
        const { getByText, getByRole } = renderFooter()

        expect(getByText('⌘B').getAttribute('title')).toBe('Toggle sidebar')
        expect(getByRole('link', { name: 'Add account' }).getAttribute('href')).toBe('/en/mail/settings')
        expect(getByRole('button', { name: 'Reorder accounts' }).getAttribute('aria-pressed')).toBe('false')
    })

    test('순서 편집 토글을 누르면 켜짐 값을 알리고 켜진 상태를 aria-pressed 로 보인다', () => {
        const { getByRole, props, rerender } = renderFooter()

        fireEvent.click(getByRole('button', { name: 'Reorder accounts' }))
        expect(props.onReorderingChange).toHaveBeenCalledWith(true)

        rerender(
            <MailIntlWrapper>
                <TooltipProvider>
                    <SidebarFooterCells {...props} isReordering />
                </TooltipProvider>
            </MailIntlWrapper>,
        )
        const toggle = getByRole('button', { name: 'Reorder accounts' })
        expect(toggle.getAttribute('aria-pressed')).toBe('true')
        expect(toggle.classList.contains('bg-foreground')).toBe(true)

        fireEvent.click(toggle)
        expect(props.onReorderingChange).toHaveBeenLastCalledWith(false)
    })

    test('계정이 둘 미만이면 순서 편집 토글을 비활성으로 둔다', () => {
        const { getByRole } = renderFooter({ canReorder: false })

        expect(getByRole('button', { name: 'Reorder accounts' }).hasAttribute('disabled')).toBe(true)
    })

    test('접힌 폭에서는 단축키 안내만 남긴다', () => {
        const { getByText, queryByRole } = renderFooter({ isCollapsed: true })

        expect(getByText('⌘B')).toBeDefined()
        expect(queryByRole('link')).toBeNull()
        expect(queryByRole('button')).toBeNull()
    })
})
