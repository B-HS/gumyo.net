import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC, MouseEvent } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LoginCell } from '@features/site-header/login-cell'

const LABEL = '로그인'
const PLACES = [
    { variant: 'header', isCollapsed: false },
    { variant: 'sidebar', isCollapsed: false },
    { variant: 'sidebar', isCollapsed: true },
] as const

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} />

describe.each(PLACES)('LoginCell $variant 접힘 $isCollapsed', (place) => {
    const renderCell = (props: Pick<ComponentProps<typeof LoginCell>, 'isCurrent' | 'isPending' | 'pendingLabel'> & { onClick?: () => void }) => {
        const { onClick, ...state } = props
        const action = onClick ? { onClick } : { href: '/login?next=%2Fboard' }
        return render(
            <TooltipProvider>
                <LoginCell {...place} {...state} {...action} label={LABEL} linkComponent={PlainLink} />
            </TooltipProvider>,
        )
    }

    test('주소를 주면 이름 있는 링크다', () => {
        renderCell({})
        const link = screen.getByRole('link', { name: LABEL })

        expect([link.getAttribute('href'), link.getAttribute('aria-label'), link.hasAttribute('aria-haspopup')]).toEqual([
            '/login?next=%2Fboard',
            LABEL,
            false,
        ])
    })

    test('누르기 처리를 주면 대화상자를 여는 버튼이다', () => {
        const handleClick = mock()
        renderCell({ onClick: handleClick })
        const button = screen.getByRole('button', { name: LABEL })
        fireEvent.click(button)

        expect(button.getAttribute('aria-haspopup')).toBe('dialog')
        expect(handleClick).toHaveBeenCalledTimes(1)
    })

    test('주소와 함께 준 누르기 처리는 링크의 이벤트를 받아 이동을 바꿀 수 있다', () => {
        const handleClick = mock((event: MouseEvent<HTMLAnchorElement>) => {
            if (!event.metaKey) event.preventDefault()
        })
        render(
            <TooltipProvider>
                <LoginCell {...place} label={LABEL} href='/login' linkComponent={PlainLink} onClick={handleClick} />
            </TooltipProvider>,
        )
        const link = screen.getByRole('link', { name: LABEL })

        expect([fireEvent.click(link), fireEvent.click(link, { metaKey: true })]).toEqual([false, true])
        expect(link.hasAttribute('aria-haspopup')).toBe(false)
    })

    test('로그인 화면에서는 지금 화면으로 알린다', () => {
        renderCell({ isCurrent: true })

        expect(screen.getByRole('link', { name: LABEL }).getAttribute('aria-current')).toBe('page')
    })

    test('지금 화면의 칸은 마우스를 올려도 글자가 바탕색으로 바뀌지 않는다', () => {
        renderCell({ isCurrent: true })
        const { classList } = screen.getByRole('link', { name: LABEL })

        expect(['bg-foreground', 'text-background', 'hover:text-foreground'].map((name) => classList.contains(name))).toEqual([true, true, false])
    })

    test('세션을 확인하는 동안 누를 것이 없고, 이름을 주면 상태로 읽힌다', () => {
        const { unmount } = renderCell({ isPending: true })
        expect([screen.queryByRole('link'), screen.queryByRole('status')]).toEqual([null, null])
        unmount()

        renderCell({ isPending: true, pendingLabel: '로그인 상태 확인 중' })
        expect(screen.getByRole('status', { name: '로그인 상태 확인 중' }).getAttribute('aria-busy')).toBe('true')
    })
})
