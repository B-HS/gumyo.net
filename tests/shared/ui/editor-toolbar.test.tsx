import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

const HINT = '올리는 중입니다'

const renderToolbar = () => {
    const handleUpload = mock()
    render(
        <TooltipProvider>
            <EditorToolbar
                label='본문 서식'
                pinned={
                    <>
                        <Popover>
                            <PopoverTrigger asChild>
                                <EditorToolbarButton label='링크' line='start' />
                            </PopoverTrigger>
                            <PopoverContent>주소</PopoverContent>
                        </Popover>
                        <EditorToolbarButton label='이미지 추가' text='이미지' hint={HINT} line='start' onClick={handleUpload} />
                    </>
                }>
                <EditorToolbarButton label='굵게' isActive />
                <EditorToolbarButton label='링크 해제' disabled />
            </EditorToolbar>
        </TooltipProvider>,
    )
    return handleUpload
}

const getButton = (name: string) => screen.getByRole('button', { name })
const pressArrowRight = (name: string) => fireEvent.keyDown(getButton(name), { key: 'ArrowRight' })
const setRect = (element: Element | null, left: number, width: number) => {
    if (element) element.getBoundingClientRect = () => new DOMRect(left, 0, width, 0)
}
const waitForFocus = (name: string) => waitFor(() => expect(document.activeElement === getButton(name)).toBe(true))

describe('EditorToolbar', () => {
    test('화살표 키로 옮기며 막힌 칸은 건너뛰고 이유가 있는 칸에는 멈춘다', async () => {
        renderToolbar()
        expect(screen.getByRole('toolbar', { name: '본문 서식' })).toBeDefined()

        await act(async () => getButton('굵게').focus())
        pressArrowRight('굵게')
        await waitForFocus('링크')

        pressArrowRight('링크')
        await waitForFocus('이미지 추가')
        expect(screen.getByRole('tooltip').textContent).toBe(HINT)
    })

    test('화살표 키로 간 칸이 일부만 보이면 다 보이게 옮긴다', async () => {
        const { container } = render(
            <EditorToolbar label='본문 서식'>
                <EditorToolbarButton label='굵게' />
                <EditorToolbarButton label='기울임' />
            </EditorToolbar>,
            { wrapper: TooltipProvider },
        )
        const scrollArea = container.querySelector('[data-slot=editor-toolbar-scroll]')
        setRect(scrollArea, 0, 50)
        setRect(getButton('굵게'), 0, 36)
        setRect(getButton('기울임'), 36, 36)
        await act(async () => getButton('굵게').focus())
        expect(scrollArea?.scrollLeft).toBe(0)

        pressArrowRight('굵게')
        await waitForFocus('기울임')
        expect(scrollArea?.scrollLeft).toBe(22)
    })

    test('스크롤되는 묶음에서 연 작은 창에 초점이 가도 도구 줄은 움직이지 않는다', async () => {
        const { container } = render(
            <EditorToolbar label='본문 서식'>
                <Popover defaultOpen>
                    <PopoverTrigger asChild>
                        <EditorToolbarButton label='유튜브' />
                    </PopoverTrigger>
                    <PopoverContent>
                        <input aria-label='주소' />
                    </PopoverContent>
                </Popover>
            </EditorToolbar>,
            { wrapper: TooltipProvider },
        )
        const scrollArea = container.querySelector('[data-slot=editor-toolbar-scroll]')
        const input = screen.getByRole('textbox', { name: '주소' })
        setRect(scrollArea, 0, 50)
        setRect(input, 60, 36)
        await act(async () => {
            input.blur()
            input.focus()
        })

        expect(document.activeElement === input).toBe(true)
        expect(scrollArea?.scrollLeft).toBe(0)
    })

    test('이유가 있는 칸은 눌러도 동작하지 않는다', () => {
        const handleUpload = renderToolbar()
        fireEvent.click(getButton('이미지 추가'))

        expect(handleUpload).not.toHaveBeenCalled()
    })

    test('처리 중인 칸은 그림만 바뀌고 글자가 남으며 눌러도 동작하지 않는다', () => {
        const handleUpload = mock()
        const { container } = render(
            <EditorToolbar label='본문 서식'>
                <EditorToolbarButton label='이미지 추가' text='이미지' isBusy onClick={handleUpload}>
                    <svg data-testid='icon' />
                </EditorToolbarButton>
            </EditorToolbar>,
            { wrapper: TooltipProvider },
        )
        fireEvent.click(getButton('이미지 추가'))

        expect(getButton('이미지 추가').textContent).toBe('이미지')
        expect([screen.queryByTestId('icon') === null, container.querySelector('[data-slot=spinner]') === null]).toEqual([true, false])
        expect(handleUpload).not.toHaveBeenCalled()
    })

    test('도구 줄 안에서 작은 창을 열면 열림 상태가 칸에 남는다', async () => {
        renderToolbar()
        await act(async () => fireEvent.click(getButton('링크')))

        expect([getButton('링크').getAttribute('data-state'), getButton('링크').getAttribute('aria-expanded')]).toEqual(['open', 'true'])
    })

    test('켜고 끄는 칸만 눌린 상태를 알린다', () => {
        renderToolbar()

        expect(['굵게', '링크 해제', '링크'].map((name) => getButton(name).getAttribute('aria-pressed'))).toEqual(['true', null, null])
    })
})
