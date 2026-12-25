import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { ReactionToggle } from '@features/reaction-toggle/reaction-toggle'

const LABEL = '좋아요'
const BOOKMARK_LABEL = '북마크'

const getToggle = (name = LABEL) => screen.getByRole('button', { name })
const getDescription = (element: HTMLElement) => document.getElementById(element.getAttribute('aria-describedby') ?? '')?.textContent
const renderInProvider = (children: ReactElement) => render(children, { wrapper: TooltipProvider })

describe('ReactionToggle', () => {
    test('켜고 꺼도 이름은 그대로이고 눌림 상태와 수가 바뀐다', () => {
        const onToggle = mock()
        const { rerender } = render(<ReactionToggle icon={<svg />} label={LABEL} count={3} isActive={false} onToggle={onToggle} />)
        fireEvent.click(getToggle())
        expect(onToggle).toHaveBeenCalledTimes(1)
        expect([getToggle().getAttribute('aria-pressed'), getDescription(getToggle())]).toEqual(['false', '3'])

        rerender(<ReactionToggle icon={<svg />} label={LABEL} count={4} isActive onToggle={onToggle} />)
        expect([getToggle().getAttribute('aria-pressed'), getDescription(getToggle())]).toEqual(['true', '4'])
    })

    test.each([
        { cell: '수가 있는 칸', count: 4 },
        { cell: '그림만 있는 칸', count: undefined },
    ])('처리하는 동안 누를 수 없고 초점은 받는다: $cell', ({ count }) => {
        const onToggle = mock()
        renderInProvider(<ReactionToggle icon={<svg />} label={LABEL} count={count} isActive isPending onToggle={onToggle} />)
        fireEvent.click(getToggle())

        expect(onToggle).not.toHaveBeenCalled()
        expect([getToggle().getAttribute('aria-busy'), getToggle().getAttribute('aria-disabled')]).toEqual(['true', 'true'])
        expect([getToggle().getAttribute('aria-pressed'), getToggle().hasAttribute('disabled')]).toEqual(['true', false])
    })

    test('그림만 있는 칸은 이름을 툴팁으로 보이고 눌린다', async () => {
        const onToggle = mock()
        renderInProvider(<ReactionToggle icon={<svg />} label={BOOKMARK_LABEL} isActive={false} onToggle={onToggle} />)
        await act(async () => getToggle(BOOKMARK_LABEL).focus())
        expect(screen.getByRole('tooltip').textContent).toBe(BOOKMARK_LABEL)
        expect(getToggle(BOOKMARK_LABEL).getAttribute('aria-pressed')).toBe('false')

        await act(async () => fireEvent.click(getToggle(BOOKMARK_LABEL)))
        expect(onToggle).toHaveBeenCalledTimes(1)
    })

    test('hasTooltip 을 끈 칸과 수가 있는 칸에는 툴팁이 없다', async () => {
        renderInProvider(
            <>
                <ReactionToggle icon={<svg />} label={BOOKMARK_LABEL} hasTooltip={false} isActive onToggle={mock()} />
                <ReactionToggle icon={<svg />} label={LABEL} count={3} isActive onToggle={mock()} />
            </>,
        )
        await act(async () => getToggle(BOOKMARK_LABEL).focus())
        expect(screen.queryByRole('tooltip')).toBeNull()

        await act(async () => getToggle().focus())
        expect(screen.queryByRole('tooltip')).toBeNull()
    })

    test.each([
        { cell: '수가 있는 칸', count: 3 },
        { cell: '그림만 있는 칸', count: undefined },
    ])('로그인하지 않은 사람에게는 눌림 상태가 없는 링크다: $cell', ({ count }) => {
        renderInProvider(<ReactionToggle icon={<svg />} label='좋아요, 로그인이 필요합니다' count={count} href='/login?next=/boards/qna/1' />)
        const link = screen.getByRole('link', { name: '좋아요, 로그인이 필요합니다' })

        expect([link.getAttribute('href'), link.getAttribute('aria-pressed')]).toEqual(['/login?next=/boards/qna/1', null])
    })
})
