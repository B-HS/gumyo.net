import { describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC, ReactNode } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SidebarNav, type SidebarNavItemData } from '@features/app-shell/sidebar-nav'
import { SidebarNavLink } from '@features/app-shell/sidebar-nav-link'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'

const LABELS = { navigation: '', description: '', open: '', close: '', expand: '', collapse: '' }
const ITEMS: SidebarNavItemData[] = [
    { href: '/', label: '홈', icon: <svg /> },
    {
        href: '/boards',
        label: '게시판',
        icon: <svg />,
        shouldMatchPrefix: true,
        children: [
            { href: '/boards/free', label: '자유', shouldMatchPrefix: true },
            { href: '/boards/qna', label: '질문', shouldMatchPrefix: true },
            { href: '/boards/review', label: '후기', shouldMatchPrefix: true },
        ],
    },
    { href: '/trips', label: '트립', icon: <svg /> },
    { href: '/trips/new', label: '새 트립', icon: <svg /> },
]
const ACTIVE_PATHS = ['/', '/boards', '/boards/qna', '/boards/qna/6f1c0f2a', '/boards/news', '/trips/new']
const ignore = () => undefined

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const inSidebar = (children: ReactNode, isCollapsed: boolean) => (
    <TooltipProvider delayDuration={0}>
        <AppSidebarContext value={{ isCollapsed, labels: LABELS, openMobile: ignore, closeMobile: ignore }}>{children}</AppSidebarContext>
    </TooltipProvider>
)

const renderNav = (activePath: string, isCollapsed = false) =>
    render(inSidebar(<SidebarNav label='주 메뉴' items={ITEMS} activePath={activePath} linkComponent={PlainLink} />, isCollapsed))

const readCurrent = () =>
    screen
        .getAllByRole('link')
        .filter((link) => link.hasAttribute('aria-current'))
        .map((link) => [link.getAttribute('href'), link.getAttribute('aria-current')])

describe('SidebarNav', () => {
    test('펼치면 하위 메뉴가 부모의 항목 안에 있다', () => {
        renderNav('/boards')
        const parent = screen.getByRole('link', { name: '게시판' }).closest('li')

        expect(screen.getByRole('navigation', { name: '주 메뉴' })).toBeDefined()
        expect([...(parent?.querySelectorAll('ul a') ?? [])].map((link) => link.getAttribute('href'))).toEqual([
            '/boards/free',
            '/boards/qna',
            '/boards/review',
        ])
    })

    test('하위 메뉴를 보고 있으면 부모가 아니라 하위만 켜진다', () => {
        renderNav('/boards/qna/6f1c0f2a')

        expect(readCurrent()).toEqual([['/boards/qna', 'page']])
    })

    test('목록에 없는 하위 경로에서는 부모가 켜진다', () => {
        renderNav('/boards/news')

        expect(readCurrent()).toEqual([['/boards', 'page']])
    })

    test.each(ACTIVE_PATHS)('%s 에서 켜진 항목은 하나다', (path) => {
        renderNav(path)

        expect(readCurrent()).toHaveLength(1)
    })

    test('접으면 하위 메뉴를 감추고 부모가 켜지며 이름은 남는다', () => {
        renderNav('/boards/qna', true)

        expect(readCurrent()).toEqual([['/boards', 'page']])
        expect(screen.queryByRole('link', { name: '질문' })).toBeNull()
        expect(screen.getByRole('link', { name: '게시판' }).hasAttribute('title')).toBe(false)
    })

    test('접었다 펴도 항목은 같은 요소라 초점과 자리가 남는다', async () => {
        const { rerender } = renderNav('/')
        const link = screen.getByRole('link', { name: '트립' })
        const className = link.className
        await act(async () => link.focus())

        await act(async () => rerender(inSidebar(<SidebarNav label='주 메뉴' items={ITEMS} activePath='/' linkComponent={PlainLink} />, true)))
        expect(document.activeElement).toBe(link)
        expect(link.className).toBe(className)
    })

    test('접힌 항목은 초점을 받으면 이름을 툴팁으로 보인다', async () => {
        renderNav('/', true)
        await act(async () => screen.getByRole('link', { name: '트립' }).focus())

        expect(screen.getByRole('tooltip').textContent).toBe('트립')
    })

    test('마우스가 이미 떠난 항목의 툴팁은 접어도 나오지 않는다', async () => {
        const nav = <SidebarNav label='주 메뉴' items={ITEMS} activePath='/' linkComponent={PlainLink} />
        const { rerender } = render(inSidebar(nav, true))
        const link = screen.getByRole('link', { name: '트립' })
        const hover = () =>
            act(async () => {
                fireEvent.pointerMove(link, { pointerType: 'mouse' })
                await new Promise((resolve) => setTimeout(resolve, 1))
            })
        const leave = () => act(async () => void fireEvent.pointerLeave(link, { pointerType: 'mouse' }))

        await hover()
        expect(screen.getByRole('tooltip').textContent).toBe('트립')

        await act(async () => rerender(inSidebar(nav, false)))
        await leave()
        await hover()
        await leave()
        await act(async () => rerender(inSidebar(nav, true)))
        expect(screen.queryByRole('tooltip')).toBeNull()
    })
})

test('SidebarNavLink 의 그림 자리에 넣은 글자는 이름에 섞이지 않는다', () => {
    render(inSidebar(<SidebarNavLink href='/trips/1' label='오사카' icon='JP' linkComponent={PlainLink} />, false))

    expect(screen.getByRole('link', { name: '오사카' }).textContent).toBe('JP오사카')
})
