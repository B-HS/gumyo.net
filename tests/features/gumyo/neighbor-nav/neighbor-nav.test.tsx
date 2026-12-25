import { beforeEach, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { NeighborNav, type NeighborNavProps } from '@features/gumyo/neighbor-nav/neighbor-nav'

const PREVIOUS = '/admin/users/u1?list=page%3D1'
const NEXT = '/admin/users/u3?list=page%3D1'
const PROPS: NeighborNavProps = { previous: PREVIOUS, next: NEXT, position: { index: 2, total: 1340 } }

const getHintOf = async (name: string) => {
    const cell = screen.getByRole('button', { name })
    expect(cell.getAttribute('aria-disabled')).toBe('true')
    fireEvent.focus(cell, { relatedTarget: document.body })
    return (await screen.findByRole('tooltip')).textContent
}

beforeEach(() => window.history.replaceState(null, '', '/admin/users/u2'))

test('이웃으로 가는 링크와 위치를 보인다', () => {
    render(<NeighborNav {...PROPS} />, { wrapper: TooltipProvider })

    expect(screen.getByRole('link', { name: '이전 항목' }).getAttribute('href')).toBe(PREVIOUS)
    expect(screen.getByRole('link', { name: '다음 항목' }).getAttribute('href')).toBe(NEXT)
    expect(screen.getByText('2 / 1,340')).toBeTruthy()
})

test.each<[string, Partial<NeighborNavProps>, string, string]>([
    ['목록의 처음', { previous: null, position: { index: 1, total: 3 } }, '이전 항목', '목록의 첫 항목입니다.'],
    ['목록의 끝', { next: null, position: { index: 3, total: 3 } }, '다음 항목', '목록의 마지막 항목입니다.'],
    ['목록을 모르는 때', { previous: null, next: null, position: null }, '다음 항목', '목록에서 열면 이전과 다음으로 옮길 수 있습니다.'],
    ['읽는 동안', { next: null, isPending: true }, '다음 항목', '목록을 불러오는 중입니다.'],
    ['다음 쪽을 읽지 못한 때', { next: null }, '다음 항목', '목록을 불러오지 못했습니다.'],
])('%s에는 막고 이유를 알린다', async (_, props, name, hint) => {
    render(<NeighborNav {...PROPS} {...props} />, { wrapper: TooltipProvider })

    expect(await getHintOf(name)).toBe(hint)
})

test('누른 칸은 옮겨 간 화면에서도 초점을 가진다', () => {
    const { unmount } = render(<NeighborNav {...PROPS} />, { wrapper: TooltipProvider })
    const link = screen.getByRole('link', { name: '다음 항목' })
    link.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(link)
    unmount()

    window.history.replaceState(null, '', NEXT)
    const { rerender } = render(<NeighborNav previous={null} next={null} position={null} isPending />, { wrapper: TooltipProvider })
    expect(document.activeElement).toBe(document.body)

    rerender(<NeighborNav {...PROPS} />)
    expect(document.activeElement).toBe(screen.getByRole('link', { name: '다음 항목' }))
})
