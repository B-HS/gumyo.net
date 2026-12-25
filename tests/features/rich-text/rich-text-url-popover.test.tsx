import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { RichTextUrlPopover } from '@features/rich-text/rich-text-url-popover'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { RICH_TEXT_TEST_LABELS } from '@tests/features/rich-text/rich-text-test-labels'

const { link } = RICH_TEXT_TEST_LABELS
const LINK_URL = 'https://example.com'
const COMPOSITION_KEY_CODE = 229
const FOCUS_SETTLE_MS = 20

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

const openPopover = async (onApply: (url: string) => void = () => undefined) => {
    const onOuterSubmit = mock()
    render(
        <TooltipProvider>
            <form onSubmit={onOuterSubmit}>
                <EditorToolbar label='본문 서식'>
                    <RichTextUrlPopover labels={link} icon='L' initialUrl='' isValidUrl={(url) => url !== ''} onApply={onApply} />
                </EditorToolbar>
                <textarea aria-label='본문' />
            </form>
        </TooltipProvider>,
    )
    await press(link.trigger)
    const field = screen.getByRole('textbox', { name: link.field })
    fireEvent.change(field, { target: { value: LINK_URL } })
    return { field, onOuterSubmit }
}

test('적용하면 스스로 닫히고 초점을 도구 버튼으로 되돌리지 않는다', async () => {
    const onApply = mock()
    await openPopover(onApply)
    await press(link.apply)

    expect(onApply.mock.calls).toEqual([[LINK_URL]])
    expect(screen.queryAllByRole('dialog')).toHaveLength(0)
    await act(() => Bun.sleep(FOCUS_SETTLE_MS))
    expect(document.activeElement?.getAttribute('aria-label')).not.toBe(link.trigger)
})

test('적용한 뒤의 초점은 onApply 가 옮긴 본문에 남고, 취소하면 도구 버튼으로 돌아온다', async () => {
    await openPopover(() => screen.getByRole('textbox', { name: '본문', hidden: true }).focus())
    await press(link.apply)
    await act(() => Bun.sleep(FOCUS_SETTLE_MS))
    expect(document.activeElement?.getAttribute('aria-label')).toBe('본문')

    await press(link.trigger)
    await press(link.cancel)
    await act(() => Bun.sleep(FOCUS_SETTLE_MS))
    expect(document.activeElement?.getAttribute('aria-label')).toBe(link.trigger)
})

test('확정한 Enter 는 바깥 글 폼을 제출하지 않게 막고, 조합 중의 Enter 는 넘긴다', async () => {
    const { field, onOuterSubmit } = await openPopover()

    expect(fireEvent.keyDown(field, { key: 'Enter', keyCode: COMPOSITION_KEY_CODE })).toBe(true)
    await act(async () => expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false))
    expect(onOuterSubmit).not.toHaveBeenCalled()
})
