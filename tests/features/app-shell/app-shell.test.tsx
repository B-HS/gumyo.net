import { afterAll, afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@sharpening/core/components/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AppShell } from '@features/app-shell/app-shell'
import { AppSidebarTrigger } from '@features/app-shell/app-sidebar-trigger'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const COOKIE_NAME = 'test_shell_state'
const LABELS = {
    navigation: '탐색 메뉴',
    description: '주요 화면으로 이동합니다.',
    open: '탐색 메뉴 열기',
    close: '닫기',
    expand: '사이드바 펼치기',
    collapse: '사이드바 접기',
}
const INITIAL_WIDTH_PX = window.innerWidth
const DESKTOP_WIDTH_PX = 1024
const MOBILE_WIDTH_PX = 390
const warnings = [spyOn(console, 'error'), spyOn(console, 'warn')]

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} onClick={(event) => event.preventDefault()} />

const SidebarState: FC = () => {
    const { isCollapsed } = useAppSidebar()
    const isMobile = useIsMobile()
    return <output>{`${isMobile ? '휴대폰' : '넓음'} ${isCollapsed ? '접힘' : '펼침'}`}</output>
}

const shell = (props: Partial<ComponentProps<typeof AppShell>> = {}) => (
    <TooltipProvider>
        <AppShell
            brand={<PlainLink href='/'>Sample</PlainLink>}
            nav={
                <>
                    <PlainLink href='/board'>게시판</PlainLink>
                    <PlainLink href='https://example.com/' target='_blank'>
                        도움말
                    </PlainLink>
                    <button type='button'>거르기</button>
                </>
            }
            footer={
                <DropdownMenu>
                    <DropdownMenuTrigger>계정</DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem asChild>
                            <PlainLink href='/settings'>설정</PlainLink>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            }
            labels={LABELS}
            cookieName={COOKIE_NAME}
            {...props}>
            <AppSidebarTrigger />
            <SidebarState />
            <input aria-label='본문 입력' />
        </AppShell>
    </TooltipProvider>
)

const notifyResize = () => window.dispatchEvent(new Event('resize'))

const resizeTo = (width: number) => {
    notifyResize()
    Object.assign(window, { innerWidth: width })
    notifyResize()
}

const countSheets = () => screen.queryAllByRole('dialog').length
const readState = () => screen.getByRole('status', { hidden: true }).textContent
const pressToggle = (target: Element = document.body, init: KeyboardEventInit = {}) =>
    act(async () => fireEvent.keyDown(target, { key: 'b', ctrlKey: true, ...init }))
const openSheet = () => act(async () => fireEvent.click(screen.getByRole('button', { name: LABELS.open })))

beforeEach(() => {
    resizeTo(DESKTOP_WIDTH_PX)
    warnings.forEach((warning) => warning.mockClear())
})

afterAll(() => resizeTo(INITIAL_WIDTH_PX))

afterEach(() => {
    writeBrowserCookie(COOKIE_NAME, '', 0)
    expect(warnings.map(({ mock: { calls } }) => calls)).toEqual([[], []])
})

describe('AppShell 넓은 화면', () => {
    test('접고 펼치면 버튼 이름과 쿠키가 따라 바뀐다', () => {
        render(shell())
        expect(document.cookie).toContain(`${COOKIE_NAME}=expanded`)

        fireEvent.click(screen.getByRole('button', { name: LABELS.collapse }))
        expect(readState()).toBe('넓음 접힘')
        expect(document.cookie).toContain(`${COOKIE_NAME}=collapsed`)
        expect(screen.queryByRole('link', { name: 'Sample' })).toBeNull()

        fireEvent.click(screen.getByRole('button', { name: LABELS.expand }))
        expect(readState()).toBe('넓음 펼침')
        expect(screen.getByRole('link', { name: 'Sample' })).toBeDefined()
    })

    test('접을 때 사라지는 링크에 있던 초점은 접기 버튼으로 가고, 남는 것의 초점은 그대로다', async () => {
        render(shell())
        focusByKeyboard(screen.getByRole('link', { name: 'Sample' }))
        await pressToggle()
        expect(document.activeElement?.getAttribute('aria-label')).toBe(LABELS.expand)

        focusByKeyboard(screen.getByRole('link', { name: '게시판' }))
        await pressToggle()
        expect(document.activeElement?.textContent).toBe('게시판')
    })

    test('접힌 채로 시작할 수 있다', () => {
        render(shell({ defaultCollapsed: true }))

        expect(readState()).toBe('넓음 접힘')
        expect(document.cookie).toContain(`${COOKIE_NAME}=collapsed`)
    })

    test('비좁은 화면에서는 접힌 채로 시작하고, 거기서 펼쳐도 넓은 화면의 상태와 쿠키는 그대로다', () => {
        const { rerender } = render(shell({ isTight: true }))
        expect(readState()).toBe('넓음 접힘')
        expect(document.cookie).toContain(`${COOKIE_NAME}=expanded`)

        fireEvent.click(screen.getByRole('button', { name: LABELS.expand }))
        expect(readState()).toBe('넓음 펼침')

        rerender(shell({ isTight: false }))
        fireEvent.click(screen.getByRole('button', { name: LABELS.collapse }))
        rerender(shell({ isTight: true }))
        expect(readState()).toBe('넓음 펼침')
        expect(document.cookie).toContain(`${COOKIE_NAME}=collapsed`)
    })

    test('Cmd+B 와 Ctrl+B 는 입력칸 안에서도 접고, Shift 를 더하면 그대로다', async () => {
        render(shell())
        await pressToggle(screen.getByRole('textbox'))
        expect(readState()).toBe('넓음 접힘')

        await pressToggle(document.body, { ctrlKey: false, metaKey: true })
        expect(readState()).toBe('넓음 펼침')

        await pressToggle(document.body, { shiftKey: true })
        expect(readState()).toBe('넓음 펼침')
    })

    test('편집기가 이미 처리한 Ctrl+B 는 무시한다', async () => {
        render(shell())
        const editor = screen.getByRole('textbox')
        editor.addEventListener('keydown', (event) => event.preventDefault())
        await pressToggle(editor)

        expect(readState()).toBe('넓음 펼침')
    })

    test('메뉴를 한 번만 그리고, 서버가 그린 사이드바는 CSS 로 휴대폰에서 숨긴다', () => {
        render(shell())
        expect(screen.getAllByRole('link', { name: '게시판' })).toHaveLength(1)

        const sidebarTag = /<aside[^>]*>/.exec(renderToStaticMarkup(shell()))?.[0]
        expect(sidebarTag).toMatch(/class="hidden [^"]*md:flex/)
    })
})

describe('AppShell 휴대폰', () => {
    beforeEach(() => resizeTo(MOBILE_WIDTH_PX))

    test('여는 버튼으로 시트를 열고 Esc 로 닫으면 초점이 돌아온다', async () => {
        render(shell({ defaultCollapsed: true }))
        expect([readState(), countSheets()]).toEqual(['휴대폰 펼침', 0])

        const trigger = screen.getByRole('button', { name: LABELS.open })
        trigger.focus()
        await openSheet()
        const sheet = screen.getByRole('dialog', { name: LABELS.navigation })
        expect(document.getElementById(sheet.getAttribute('aria-describedby') ?? '')?.textContent).toBe(LABELS.description)
        expect(screen.getAllByRole('link', { name: '게시판' })).toHaveLength(1)

        await act(async () => fireEvent.keyDown(sheet, { key: 'Escape' }))
        expect(countSheets()).toBe(0)
        await waitFor(() => expect(document.activeElement === trigger).toBe(true))
    })

    test.each(['Sample', '게시판'])('%s 링크를 누르면 닫힌다', async (name) => {
        render(shell())
        await openSheet()
        await act(async () => fireEvent.click(screen.getByRole('link', { name })))

        expect(countSheets()).toBe(0)
    })

    test('계정 메뉴의 링크를 눌러도 닫힌다', async () => {
        render(shell())
        await openSheet()
        await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '계정' }), { key: 'Enter' }))
        await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '설정' })))

        expect(countSheets()).toBe(0)
    })

    test.each([
        ['새 탭으로 여는 링크', '도움말', {}],
        ['Cmd 와 함께 누른 링크', '게시판', { metaKey: true }],
        ['Ctrl 과 함께 누른 링크', '게시판', { ctrlKey: true }],
    ])('%s 로는 닫히지 않는다', async (_, name, init) => {
        render(shell())
        await openSheet()
        await act(async () => fireEvent.click(screen.getByRole('link', { name }), init))

        expect(countSheets()).toBe(1)
    })

    test('바닥에서 연 대화상자 안의 링크를 눌러도 대화상자와 입력이 남는다', async () => {
        render(
            shell({
                footer: (
                    <Dialog>
                        <DialogTrigger>로그인</DialogTrigger>
                        <DialogContent>
                            <DialogTitle>로그인 창</DialogTitle>
                            <DialogDescription>메일로 로그인합니다.</DialogDescription>
                            <input aria-label='메일' />
                            <PlainLink href='/privacy'>방침</PlainLink>
                        </DialogContent>
                    </Dialog>
                ),
            }),
        )
        await openSheet()
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '로그인' })))
        fireEvent.change(screen.getByRole('textbox', { name: '메일' }), { target: { value: 'haneul' } })
        await act(async () => fireEvent.click(screen.getByRole('link', { name: '방침' })))

        expect(screen.getByRole<HTMLInputElement>('textbox', { name: '메일' }).value).toBe('haneul')
        expect(document.querySelectorAll('[data-slot="bar-sheet"]')).toHaveLength(1)
    })

    test('링크가 아닌 것을 누르면 열려 있다', async () => {
        render(shell())
        await openSheet()
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '거르기' })))

        expect(countSheets()).toBe(1)
    })

    test('Ctrl+B 로 열고 닫으며 접힘 쿠키는 바꾸지 않는다', async () => {
        render(shell())
        await pressToggle()
        expect(countSheets()).toBe(1)
        expect(document.cookie).toContain(`${COOKIE_NAME}=expanded`)

        await pressToggle()
        expect(countSheets()).toBe(0)
    })

    test('화면이 넓어지면 닫히고 다시 좁아져도 닫혀 있다', async () => {
        render(shell())
        await openSheet()
        await act(async () => resizeTo(DESKTOP_WIDTH_PX))
        expect(countSheets()).toBe(0)

        await act(async () => resizeTo(MOBILE_WIDTH_PX))
        expect(countSheets()).toBe(0)
    })
})

test('셸 밖에서 상태를 읽으면 오류를 던지고, 여는 버튼은 그려지지 않는다', () => {
    expect(() => renderToStaticMarkup(<SidebarState />)).toThrow('AppShell')
    expect(renderToStaticMarkup(<AppSidebarTrigger />)).toBe('')
})
