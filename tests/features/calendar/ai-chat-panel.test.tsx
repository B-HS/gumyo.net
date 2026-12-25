import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AiChatPanel, type AiChatPanelProps } from '@features/calendar/ai-chat-panel/ai-chat-panel'

const renderPanel = (changes: Partial<AiChatPanelProps> = {}) => {
    const props: AiChatPanelProps = {
        isOpen: true,
        layout: 'inline',
        width: 400,
        providers: [{ provider: 'codex', displayName: 'Codex' }],
        provider: 'codex',
        models: [
            { modelId: 'large', displayName: 'Large' },
            { modelId: 'small', displayName: 'Small' },
        ],
        modelId: 'large',
        isLoadingModels: false,
        isRefreshingModels: false,
        messages: [],
        question: '내일 일정은?',
        isAnswering: false,
        failure: null,
        onWidthChange: mock(),
        onProviderChange: mock(),
        onModelChange: mock(),
        onRefreshModels: mock(),
        onQuestionChange: mock(),
        onSend: mock(),
        onResend: mock(),
        onCancel: mock(),
        onClose: mock(),
        ...changes,
    }
    render(
        <TooltipProvider>
            <AiChatPanel {...props} />
        </TooltipProvider>,
    )
    return props
}
const getRefreshButton = () => screen.getByRole('button', { name: '모델 목록 갱신' })
const getSendButton = () => screen.getByRole<HTMLButtonElement>('button', { name: '보내기' })

test('모델이 있으면 아이콘 버튼으로 목록을 갱신하고 보낼 수 있다', () => {
    const { onRefreshModels, onSend } = renderPanel()
    expect(getRefreshButton().textContent).toBe('')
    fireEvent.click(getRefreshButton())
    fireEvent.click(getSendButton())

    expect(onRefreshModels).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith('내일 일정은?')
})

test('모델이 없으면 보내기를 막고 글자가 있는 버튼으로 목록 갱신을 안내한다', () => {
    const { onRefreshModels, onSend } = renderPanel({ models: [], modelId: '' })
    expect(screen.getByText('켜진 모델이 없습니다. 모델 목록을 갱신하세요.')).toBeTruthy()
    expect(screen.queryByRole('combobox', { name: '모델' })).toBeNull()
    expect(getSendButton().disabled).toBe(true)
    fireEvent.keyDown(screen.getByRole('textbox', { name: '질문' }), { key: 'Enter' })
    fireEvent.click(screen.getByText('모델 목록 갱신'))

    expect(onSend).not.toHaveBeenCalled()
    expect(onRefreshModels).toHaveBeenCalledTimes(1)
})

test('갱신 중에는 목록을 다시 갱신하지 않는다', () => {
    const { onRefreshModels } = renderPanel({ isRefreshingModels: true })
    expect(getRefreshButton().getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(getRefreshButton())

    expect(onRefreshModels).not.toHaveBeenCalled()
})
