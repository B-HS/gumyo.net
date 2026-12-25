import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { BarButton } from '@shared/ui/bar-button'

const LABEL = '저장'

describe('BarButton', () => {
    test('글자가 이름이고 aria-label 을 넘기면 그 이름을 쓴다', () => {
        render(
            <>
                <BarButton label={LABEL} isCollapsible />
                <BarButton label='추가' aria-label='항공편 추가' />
            </>,
        )

        expect(screen.getByRole('button', { name: LABEL }).getAttribute('type')).toBe('button')
        expect(screen.getByRole('button', { name: '항공편 추가' }).textContent).toBe('추가')
    })

    test('처리 중이면 글자를 그대로 두고 누름과 폼 제출을 막는다', () => {
        const handleClick = mock()
        const handleSubmit = mock()
        render(
            <form onSubmit={handleSubmit}>
                <BarButton label={LABEL} type='submit' isBusy onClick={handleClick} />
            </form>,
        )
        const button = screen.getByRole('button', { name: LABEL })
        fireEvent.click(button)

        expect(button.textContent).toBe(LABEL)
        expect([button.getAttribute('aria-disabled'), button.getAttribute('aria-busy'), button.hasAttribute('disabled')]).toEqual([
            'true',
            'true',
            false,
        ])
        expect(handleClick).not.toHaveBeenCalled()
        expect(handleSubmit).not.toHaveBeenCalled()
    })

    test('주소가 있으면 링크이고, 막히면 이동할 수 없는 버튼이 된다', () => {
        const { rerender } = render(<BarButton label={LABEL} href='/write' />)
        expect(screen.getByRole('link', { name: LABEL }).getAttribute('href')).toBe('/write')

        rerender(<BarButton label={LABEL} href='/write' disabled />)
        expect(screen.queryByRole('link')).toBeNull()
        expect(screen.getByRole('button', { name: LABEL }).hasAttribute('disabled')).toBe(true)
    })

    test('새 탭과 내려받기 속성은 링크에만 붙는다', () => {
        const { rerender } = render(<BarButton label={LABEL} href='/calendar.ics' linkComponent='a' target='_blank' rel='noopener' download />)
        const link = screen.getByRole('link', { name: LABEL })
        expect(['target', 'rel', 'download'].map((name) => link.getAttribute(name))).toEqual(['_blank', 'noopener', ''])

        rerender(<BarButton label={LABEL} href='/calendar.ics' linkComponent='a' target='_blank' download disabled />)
        const button = screen.getByRole('button', { name: LABEL })
        expect(['target', 'download'].map((name) => button.hasAttribute(name))).toEqual([false, false])
    })

    test('isBlocked 면 disabled 없이 누름과 폼 제출을 막는다', () => {
        const [handleClick, handleSubmit] = [mock(), mock()]
        render(
            <form onSubmit={handleSubmit}>
                <BarButton label={LABEL} type='submit' isBlocked onClick={handleClick} />
            </form>,
        )
        const button = screen.getByRole('button', { name: LABEL })
        fireEvent.click(button)

        expect([button.hasAttribute('disabled'), button.getAttribute('aria-disabled'), button.hasAttribute('aria-busy')]).toEqual([
            false,
            'true',
            false,
        ])
        expect([handleClick.mock.calls.length, handleSubmit.mock.calls.length]).toEqual([0, 0])
    })

    test('지금 화면의 칸은 안쪽 링크가 반전하고 aria-current 를 갖는다', () => {
        render(<BarButton label={LABEL} href='/login' linkComponent='a' isActive aria-current='page' />)
        const link = screen.getByRole('link', { name: LABEL })

        expect(link.getAttribute('aria-current')).toBe('page')
        expect(['bg-foreground', 'text-background', 'text-muted-foreground'].map((name) => link.classList.contains(name))).toEqual([
            true,
            true,
            false,
        ])
    })

    test('고른 값이 있는 칸만 글자가 진하고, 그림만 남는 폭에서는 바탕으로도 보인다', () => {
        render(
            <>
                <BarButton label='기본 순서' isCollapsible />
                <BarButton label='이름순' isCollapsible hasSelection />
            </>,
        )

        expect(
            screen
                .getAllByRole('button')
                .map((button) => ['text-muted-foreground', 'text-foreground', 'max-sm:bg-muted'].map((name) => button.classList.contains(name))),
        ).toEqual([
            [true, false, false],
            [false, true, true],
        ])
    })

    test('처리 중인 링크는 이동하지 않는다', () => {
        render(<BarButton label={LABEL} href='/write' linkComponent='a' isBusy />)

        expect(fireEvent.click(screen.getByRole('link', { name: LABEL }))).toBe(false)
    })

    test('글자 뒤 그림은 이름에 들지 않고 그림만 남는 폭에서 숨는다', () => {
        render(<BarButton label={LABEL} isCollapsible trailing={<svg data-testid='arrow' />} />)
        const slot = screen.getByTestId('arrow').parentElement

        expect(screen.getByRole('button', { name: LABEL }).lastElementChild).toBe(slot)
        expect([slot?.getAttribute('aria-hidden'), slot?.classList.contains('max-sm:hidden')]).toEqual(['true', true])
    })
})
