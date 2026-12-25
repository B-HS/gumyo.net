import { afterEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { ScreenColorButton } from '@features/badge/badge-editor/screen-color-button'

const LABEL = 'Pick the background from the screen'

const supportEyeDropper = (open: () => Promise<{ sRGBHex: string }>) => {
    window.EyeDropper = class {
        open = open
    }
}

const renderButton = () => {
    const onPick = mock()
    render(
        <TooltipProvider>
            <ScreenColorButton label={LABEL} onPick={onPick} />
        </TooltipProvider>,
    )

    return onPick
}

const press = () => act(async () => fireEvent.click(screen.getByRole('button', { name: LABEL })))

afterEach(() => {
    delete window.EyeDropper
})

test('브라우저가 지원하지 않으면 그리지 않는다', () => {
    renderButton()
    expect(screen.queryByRole('button')).toBeNull()
})

test('고른 색을 소문자 여섯 자리로 넘긴다', async () => {
    supportEyeDropper(async () => ({ sRGBHex: '#42B883' }))
    const onPick = renderButton()
    await press()
    expect(onPick.mock.calls).toEqual([['#42b883']])
})

test('취소하거나 색이 아닌 값이면 아무 일도 하지 않는다', async () => {
    const open = mock(async () => ({ sRGBHex: 'transparent' }))
    open.mockRejectedValueOnce(new DOMException('canceled', 'AbortError'))
    supportEyeDropper(open)
    const onPick = renderButton()
    await press()
    await press()
    expect(open).toHaveBeenCalledTimes(2)
    expect(onPick).not.toHaveBeenCalled()
})
