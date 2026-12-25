import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type ComponentProps, type FC, useState } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'

const navigation = await import('next/navigation')
const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { ActionMenu } = await import('@shared/ui/action-menu')
const { BarSheet } = await import('@shared/ui/bar-sheet')
const { LocaleDropdown } = await import('@shared/ui/locale-dropdown')
const { requestLeave } = await import('@shared/ui/request-leave')
const { installHistoryGate } = await import('@shared/lib/history-gate')
const { UnsavedChangesGuard } = await import('@shared/ui/unsaved-changes-guard')

const FOCUS_SETTLE_MS = 20
const LABELS = { title: '저장하지 않은 변경', description: '이 화면을 떠나면 사라집니다.', confirm: '나가기', cancel: '계속 편집' }

const renderGuard = (props: Partial<ComponentProps<typeof UnsavedChangesGuard>> = {}, linkProps: ComponentProps<'a'> = {}) => {
    const onClick = mock((event: Event) => event.preventDefault())
    const { getByText, unmount } = render(
        <>
            <a href='/article?page=2#list' {...linkProps}>
                링크
            </a>
            <UnsavedChangesGuard isDirty labels={LABELS} {...props} />
        </>,
    )
    const link = getByText('링크')
    link.addEventListener('click', onClick)
    return { link, unmount }
}

const SheetSample: FC = () => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <button type='button' onClick={() => setIsOpen(true)}>
                메뉴
            </button>
            <BarSheet isOpen={isOpen} size='menu' title='탐색' description='화면 이동' closeLabel='닫기' onOpenChange={setIsOpen}>
                <a href='/article' onClick={() => setIsOpen(false)}>
                    글 목록
                </a>
            </BarSheet>
            <UnsavedChangesGuard isDirty labels={LABELS} />
        </>
    )
}

const isAsked = () => screen.queryByRole('alertdialog', { name: LABELS.title }) !== null
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const isFocused = (name: string) => document.activeElement === screen.getByRole('button', { name })
const pressLink = (link: HTMLElement) =>
    act(async () => {
        link.focus()
        fireEvent.click(link)
        await Bun.sleep(FOCUS_SETTLE_MS)
    })
const moveHistoryTo = (path: string) => {
    window.history.replaceState(null, '', path)
    act(() => {
        window.dispatchEvent(new PopStateEvent('popstate'))
    })
}
const warnsBeforeUnload = () => !fireEvent(window, new Event('beforeunload', { cancelable: true }))

afterEach(() => {
    push.mockClear()
    window.history.replaceState(null, '', '/')
})

describe('UnsavedChangesGuard', () => {
    test('링크를 누르면 묻고 확인하면 쿼리와 해시까지 그 주소로 간다', () => {
        const { link } = renderGuard()

        fireEvent.click(link)
        expect(isAsked()).toBe(true)
        expect(push).not.toHaveBeenCalled()

        press(LABELS.confirm)
        expect(isAsked()).toBe(false)
        expect(push.mock.calls).toEqual([['/article?page=2#list']])
    })

    test('계속 편집을 고르면 옮기지 않고 다음에도 다시 묻는다', () => {
        const { link } = renderGuard()

        fireEvent.click(link)
        press(LABELS.cancel)
        expect(isAsked()).toBe(false)
        expect(push).not.toHaveBeenCalled()

        fireEvent.click(link)
        expect(isAsked()).toBe(true)
    })

    test('메뉴의 링크를 누르고 머물면 초점이 메뉴를 연 버튼으로 돌아온다', async () => {
        render(
            <>
                <ActionMenu trigger={<button type='button'>더보기</button>} items={[{ key: 'edit', label: '편집', href: '/article/edit' }]} />
                <UnsavedChangesGuard isDirty labels={LABELS} />
            </>,
        )
        await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '더보기' }), { key: 'ArrowDown' }))
        await pressLink(screen.getByRole('menuitem', { name: '편집' }))
        expect([isAsked(), screen.queryByRole('menu')]).toEqual([true, null])

        press(LABELS.cancel)
        await waitFor(() => expect(isFocused('더보기')).toBe(true))
    })

    test('시트를 닫는 링크를 누르고 머물면 초점이 시트를 연 버튼으로 돌아온다', async () => {
        render(<SheetSample />)
        const opener = screen.getByRole('button', { name: '메뉴' })
        opener.focus()
        fireEvent.click(opener)
        await pressLink(screen.getByRole('link', { name: '글 목록' }))
        expect([isAsked(), screen.queryByRole('dialog')]).toEqual([true, null])

        fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
        await waitFor(() => expect(isFocused('메뉴')).toBe(true))
    })

    test.each([
        ['새 탭으로 여는 누름', {}, { metaKey: true }],
        ['가운데 단추', {}, { button: 1 }],
        ['target 이 있는 링크', { target: '_blank' }, {}],
        ['내려받기', { download: 'a.png' }, {}],
        ['다른 사이트', { href: 'https://example.com/' }, {}],
        ['메일 주소', { href: 'mailto:haneul@example.com' }, {}],
        ['같은 화면의 해시', { href: '#section' }, {}],
    ])('%s 은 막지 않는다', (_, linkProps, init) => {
        fireEvent.click(renderGuard({}, linkProps).link, init)

        expect(isAsked()).toBe(false)
    })

    test('언어를 바꾸기 전에 묻고, 머물면 초점이 언어 칸으로 돌아오며, 확인하면 바꾼다', async () => {
        const onChange = mock()
        render(
            <TooltipProvider>
                <LocaleDropdown value='ko' label='언어 {current}' menuLabel='언어' onChange={(locale) => requestLeave(() => onChange(locale))} />
                <UnsavedChangesGuard isDirty labels={LABELS} />
            </TooltipProvider>,
        )
        const pickEnglish = async () => {
            await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '언어 한국어' }), { key: 'ArrowDown' }))
            await pressLink(screen.getByRole('menuitemradio', { name: 'English' }))
        }

        await pickEnglish()
        expect([isAsked(), onChange.mock.calls.length]).toEqual([true, 0])
        press(LABELS.cancel)
        await waitFor(() => expect(isFocused('언어 한국어')).toBe(true))

        await pickEnglish()
        press(LABELS.confirm)
        expect(onChange.mock.calls).toEqual([['en']])
        expect([isAsked(), push.mock.calls.length]).toEqual([false, 0])
    })

    test('쓰던 것이 없는 화면에서는 떠나는 일을 바로 한다', () => {
        const action = mock()
        renderGuard({ isDirty: false })
        requestLeave(action)

        expect(action).toHaveBeenCalledTimes(1)
        expect(isAsked()).toBe(false)
    })

    test('바뀐 것이 없으면 묻지 않는다', () => {
        fireEvent.click(renderGuard({ isDirty: false }).link)

        expect(isAsked()).toBe(false)
        expect(warnsBeforeUnload()).toBe(false)
    })

    test('새로고침과 창 닫기는 브라우저가 묻고 화면을 떠나면 그친다', () => {
        const { unmount } = renderGuard()
        expect(warnsBeforeUnload()).toBe(true)

        unmount()
        expect(warnsBeforeUnload()).toBe(false)
    })

    test('뒤로 가기를 막고 물으며, 머물면 쓰던 것이 남고 나가기를 고르면 뒤로 간다', () => {
        const [onRouterPop, go] = [mock(), spyOn(window.history, 'go').mockImplementation(() => {})]
        window.history.replaceState(null, '', '/events/1')
        installHistoryGate()
        window.addEventListener('popstate', onRouterPop)
        render(
            <>
                <input aria-label='제목' defaultValue='휴가' />
                <UnsavedChangesGuard isDirty isHistoryGuarded labels={LABELS} />
            </>,
        )
        fireEvent.change(screen.getByLabelText('제목'), { target: { value: '고친 제목' } })

        moveHistoryTo('/events')
        moveHistoryTo('/events/1')
        expect([isAsked(), go.mock.calls, onRouterPop.mock.calls.length]).toEqual([true, [[1]], 0])

        press(LABELS.cancel)
        expect([isAsked(), screen.getByLabelText<HTMLInputElement>('제목').value]).toEqual([false, '고친 제목'])

        moveHistoryTo('/events')
        moveHistoryTo('/events/1')
        press(LABELS.confirm)
        expect(go.mock.calls).toEqual([[1], [1], [-1]])

        moveHistoryTo('/events')
        expect([isAsked(), onRouterPop.mock.calls.length]).toEqual([false, 1])

        window.removeEventListener('popstate', onRouterPop)
        go.mockRestore()
    })

    test.each([
        ['켜지 않은 화면', { isHistoryGuarded: false }],
        ['바뀐 것이 없는 화면', { isHistoryGuarded: true, isDirty: false }],
    ])('%s 의 뒤로 가기는 막지 않는다', (_, props) => {
        const onRouterPop = mock()
        window.addEventListener('popstate', onRouterPop, { once: true })
        renderGuard(props)

        moveHistoryTo('/events')
        expect([isAsked(), onRouterPop.mock.calls.length]).toEqual([false, 1])
    })

    test('넘겨받은 일은 확인한 뒤에만 하고 어느 쪽을 골라도 비운다', () => {
        const [pendingAction, onPendingActionChange] = [mock(), mock()]
        renderGuard({ pendingAction, onPendingActionChange })

        press(LABELS.cancel)
        expect(pendingAction).not.toHaveBeenCalled()

        press(LABELS.confirm)
        expect(pendingAction).toHaveBeenCalledTimes(1)
        expect(onPendingActionChange.mock.calls).toEqual([[null], [null]])
        expect(push).not.toHaveBeenCalled()
    })
})
