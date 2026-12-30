import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { type HubCall, stubHub } from '@tests/support/stub-hub'
import { AiSheet } from '@widgets/mail/ai-panel/ai-sheet.client'

let calls: HubCall[] = []

const renderSheet = (open: boolean) => {
    const onOpenChange = mock()
    render(
        <TooltipProvider>
            <AiSheet open={open} onOpenChange={onOpenChange} accountId={undefined} folderId={undefined} folderName={null} messageId={undefined} />
        </TooltipProvider>,
        { wrapper: createMailWrapper() },
    )
    return { onOpenChange }
}

beforeEach(() => {
    calls = stubHub(() => Response.json({ success: true, ...createMailboxPage([]) }))
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('좁은 화면의 AI 시트', () => {
    test('이름이 있는 대화 상자 안에 패널을 그린다', async () => {
        renderSheet(true)
        const dialog = screen.getByRole('dialog', { name: 'AI assistant' })
        expect(within(dialog).getByRole('complementary', { name: 'AI assistant' })).toBeDefined()
        expect(await within(dialog).findByText('No AI provider connected')).toBeDefined()
    })

    test('패널의 닫기는 시트를 닫는다', () => {
        const { onOpenChange } = renderSheet(true)
        fireEvent.click(screen.getByRole('button', { name: 'Close' }))
        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    test('닫혀 있으면 그리지도 요청하지도 않는다', () => {
        renderSheet(false)
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(calls).toEqual([])
    })
})
