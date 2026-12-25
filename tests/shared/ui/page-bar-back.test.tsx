import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { PageBarBack } from '@shared/ui/page-bar-back'

const LIST_URL = 'http://localhost:3000/board?page=3'
const DETAIL_URL = 'http://localhost:3000/board/7'

const PlainLink: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const stubHistoryEntries = (urls: string[], index: number) =>
    Object.defineProperty(window, 'navigation', {
        configurable: true,
        value: { currentEntry: { index }, entries: () => urls.map((url) => ({ url })) },
    })

const renderBack = () => {
    render(<PageBarBack href='/board' label='게시글 목록' linkComponent={PlainLink} />)
    return screen.getByRole('link', { name: '게시글 목록' })
}

const click = (link: HTMLElement, init: MouseEventInit = {}) => {
    const back = spyOn(window.history, 'back').mockImplementation(() => undefined)
    const isPrevented: boolean[] = []
    window.addEventListener(
        'click',
        (event) => {
            isPrevented.push(event.defaultPrevented)
            event.preventDefault()
        },
        { once: true },
    )
    fireEvent.click(link, { button: 0, ...init })
    const result = { isPrevented: isPrevented[0], backCount: back.mock.calls.length }
    back.mockRestore()
    return result
}

afterEach(() => {
    Reflect.deleteProperty(window, 'navigation')
})

describe('PageBarBack', () => {
    test('바로 앞 기록이 그 목록이면 뒤로 가서 보던 쪽과 조건을 남긴다', () => {
        stubHistoryEntries([LIST_URL, DETAIL_URL], 1)

        expect(click(renderBack())).toEqual({ isPrevented: true, backCount: 1 })
    })

    test('바로 앞 기록이 다른 화면이면 링크로 간다', () => {
        stubHistoryEntries([LIST_URL, 'http://localhost:3000/', DETAIL_URL], 2)

        expect(click(renderBack())).toEqual({ isPrevented: false, backCount: 0 })
    })

    test('앞 기록이 없거나 Navigation API 가 없으면 링크로 간다', () => {
        const link = renderBack()
        expect(click(link)).toEqual({ isPrevented: false, backCount: 0 })

        stubHistoryEntries([DETAIL_URL], 0)
        expect(click(link)).toEqual({ isPrevented: false, backCount: 0 })
    })

    test('새 탭으로 여는 클릭은 가로채지 않는다', () => {
        stubHistoryEntries([LIST_URL, DETAIL_URL], 1)
        const link = renderBack()

        expect(click(link, { metaKey: true })).toEqual({ isPrevented: false, backCount: 0 })
        expect(click(link, { ctrlKey: true })).toEqual({ isPrevented: false, backCount: 0 })
    })

    test('그림만 있는 칸도 이름을 갖는다', () => {
        render(
            <TooltipProvider>
                <PageBarBack href='/board' label='게시글 목록' variant='icon' linkComponent={PlainLink} />
            </TooltipProvider>,
        )

        expect(screen.getByRole('link', { name: '게시글 목록' }).getAttribute('href')).toBe('/board')
    })
})
