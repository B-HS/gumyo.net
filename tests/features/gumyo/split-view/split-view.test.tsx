import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SplitPane } from '@features/gumyo/split-view/split-pane'
import { SplitView } from '@features/gumyo/split-view/split-view'

const renderView = (isDetailOpen: boolean) =>
    render(
        <TooltipProvider>
            <SplitView
                isDetailOpen={isDetailOpen}
                list={<SplitPane label='메시지 목록' title='메시지' bottom='1–20' />}
                detail={<SplitPane label='메시지' title='홍길동' titleTag='h2' back={{ href: '/admin/messages', label: '목록으로' }} />}
            />
        </TooltipProvider>,
    )
const isNarrowHidden = (name: string) => screen.getByRole('region', { name }).parentElement?.classList.contains('max-lg:hidden')
test.each([
    { isDetailOpen: false, hidden: [false, true] },
    { isDetailOpen: true, hidden: [true, false] },
])('좁은 화면에는 하나만 보인다(상세 $isDetailOpen)', ({ isDetailOpen, hidden }) => {
    renderView(isDetailOpen)
    expect(['메시지 목록', '메시지'].map(isNarrowHidden)).toEqual([...hidden])
})

test('돌아가기는 본문 칸에만 있다', () => {
    renderView(true)
    const [list, detail] = ['메시지 목록', '메시지'].map((name) => within(screen.getByRole('region', { name })))

    expect(list?.queryByRole('link')).toBeNull()
    expect(detail?.getByRole('link', { name: '목록으로' }).getAttribute('href')).toBe('/admin/messages')
})
