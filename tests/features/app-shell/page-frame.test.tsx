import { describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { PageFrame } from '@features/app-shell/page-frame'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'

const SCROLLED_PX = 240
const BACK = { href: '/board', label: '게시글 목록' }
const LABELS = { navigation: '', description: '', open: '탐색 메뉴 열기', close: '', expand: '', collapse: '' }

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const publicFrame = (props: ComponentProps<typeof PageFrame>) => (
    <TooltipProvider>
        <PageFrame linkComponent={PlainLink} {...props} />
    </TooltipProvider>
)

const shellFrame = (props: ComponentProps<typeof PageFrame>, openMobile = () => undefined) => (
    <AppSidebarContext value={{ isCollapsed: false, isMobile: true, labels: LABELS, toggle: openMobile, openMobile, closeMobile: () => undefined }}>
        {publicFrame(props)}
    </AppSidebarContext>
)

const readBar = (container: HTMLElement) => {
    const bar = container.querySelector('[data-slot="page-bar"]')
    return {
        cells: [...(bar?.querySelectorAll('button, a') ?? [])].map((cell) => cell.getAttribute('aria-label')),
        isSticky: bar?.classList.contains('sticky'),
    }
}

describe('PageFrame', () => {
    test('셸 안에서는 막대가 붙고, 첫 칸은 메뉴 열기, 다음은 돌아가기다', () => {
        const opened: string[] = []
        const { container } = render(shellFrame({ title: '게시판', back: BACK }, () => void opened.push('open')))

        expect(readBar(container)).toEqual({ cells: ['탐색 메뉴 열기', '게시글 목록'], isSticky: true })
        expect(screen.getByRole('heading', { level: 1, name: '게시판' })).toBeDefined()

        fireEvent.click(screen.getByRole('button', { name: '탐색 메뉴 열기' }))
        expect(opened).toEqual(['open'])
    })

    test('셸이 없는 공개 화면에서는 메뉴 칸 없이 그리고 막대를 붙이지 않는다', () => {
        const { container } = render(publicFrame({ title: '게시판', back: BACK, children: <p>본문</p> }))

        expect(readBar(container)).toEqual({ cells: ['게시글 목록'], isSticky: false })
        expect(screen.getByRole('heading', { level: 1, name: '게시판' })).toBeDefined()
        expect(screen.getByText('본문')).toBeDefined()
    })

    test('scrollKey 가 바뀔 때만 본문이 맨 위에서 다시 시작한다', () => {
        const list = (page: string, title: string) => shellFrame({ title, scrollKey: page, children: <p>{title}</p> })
        const { container, rerender } = render(list('1', '첫 쪽'))
        const findViewport = () => container.querySelector('[data-slot="virtual-scroll-viewport"]')
        Object.assign(findViewport() ?? {}, { scrollTop: SCROLLED_PX })

        rerender(list('1', '새로 고친 첫 쪽'))
        expect(findViewport()?.scrollTop).toBe(SCROLLED_PX)

        rerender(list('2', '둘째 쪽'))
        expect([findViewport()?.scrollTop, findViewport()?.textContent]).toEqual([0, '둘째 쪽'])
    })

    test('도구 줄과 하단 바는 스크롤 영역 밖에 있다', () => {
        const { container } = render(
            shellFrame({
                title: '게시판',
                toolbar: <p>거르기</p>,
                bottom: <p>쪽 이동</p>,
                contentClassName: '@container/board',
                children: <p>본문</p>,
            }),
        )
        const viewport = container.querySelector('[data-slot="virtual-scroll-viewport"]')

        expect(viewport?.textContent).toBe('본문')
        expect(viewport?.classList.contains('@container/board')).toBe(true)
        expect([...(container.querySelector('[data-slot="page-frame"]')?.children ?? [])].map((part) => part.textContent)).toEqual([
            '게시판',
            '거르기',
            '본문',
            '쪽 이동',
        ])
    })
})
