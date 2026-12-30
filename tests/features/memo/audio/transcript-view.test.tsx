import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Editor } from '@tiptap/core'
import { ApiError } from '@shared/api/api-error'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)

const CHOICE = { key: 'anthropic/a', label: 'Claude', choice: { provider: 'anthropic', modelId: 'a' } }
mock.module('@features/memo/ask/use-ai-choices', () => ({
    useAiChoices: () => ({ options: [CHOICE], chosen: CHOICE, isLoading: false, hasAny: true, choose: () => undefined }),
}))
const ai = await import('@entities/ai/ai.api')
const streamAiChat = mock<(request: unknown, options: { onDelta: (text: string) => void }) => Promise<void>>()
mock.module('@entities/ai/ai.api', () => ({ ...ai, streamAiChat }))

const { fileApi } = await import('@entities/memo/file/file.api')
const { BODY_SCHEMA_EXTENSIONS } = await import('@features/memo/body-schema/body-schema-extensions')
const { TranscriptView } = await import('@features/memo/audio/transcript-view')

const formerRead = fileApi.readTranscript
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

const start = async () => {
    fileApi.readTranscript = async () => [
        { startMs: 0, endMs: 900, text: '시작할게요' },
        { startMs: 65_000, endMs: 66_000, text: '금요일까지 할게요' },
    ]
    const editor = new Editor({
        extensions: [...BODY_SCHEMA_EXTENSIONS],
        content: {
            type: 'doc',
            content: [
                { type: 'audio', attrs: { fileId: 'sound' } },
                { type: 'paragraph', content: [{ type: 'text', text: '끝' }] },
            ],
        },
    })
    const seek = mock()
    render(
        <QueryClientProvider client={new QueryClient()}>
            <TranscriptView fileId='sound' name='회의' editor={editor} isMeetingOver={false} onSeek={seek} />
        </QueryClientProvider>,
    )
    await screen.findByText('시작할게요')
    return { editor, seek }
}
const listTypes = (editor: Editor) => editor.getJSON().content.map(({ type }) => type)

afterEach(() => {
    cleanup()
    fileApi.readTranscript = formerRead
    streamAiChat.mockReset()
})

test('받아쓴 줄을 누르면 그 시각부터 듣고, 본문에 넣으면 소리 바로 아래에 들어간다', async () => {
    const { editor, seek } = await start()
    await press(screen.getByRole('button', { name: '1:05부터 듣기: 금요일까지 할게요' }))
    expect(seek).toHaveBeenCalledWith(65_000)
    await press(screen.getByRole('button', { name: '본문에 넣기' }))
    expect(editor.getText({ blockSeparator: '|' })).toContain('시작할게요|금요일까지 할게요|끝')
})

test('요약을 받아 보고 나서 소리 아래에 넣는다. 실패하면 까닭을 보이고 다시 묻는다', async () => {
    const { editor } = await start()
    streamAiChat.mockImplementationOnce(async () => {
        throw new ApiError('RATE_LIMITED')
    })
    await press(screen.getByRole('button', { name: '요약' }))
    const dialog = await screen.findByRole('dialog', { name: '소리 요약' })
    expect(within(dialog).queryByRole('button', { name: '소리 아래에 넣기' })).toBeNull()

    streamAiChat.mockImplementationOnce(async (_request, { onDelta }) => {
        onDelta('### 할 일\n\n')
        onDelta('- [ ] 금요일까지 하기')
    })
    await press(await within(dialog).findByRole('button', { name: memoKo.memo.askAgain }))
    expect(await within(dialog).findByText('금요일까지 하기')).toBeTruthy()
    expect(listTypes(editor)).toEqual(['audio', 'paragraph'])
    await press(within(dialog).getByRole('button', { name: '소리 아래에 넣기' }))
    await act(async () => Bun.sleep(50))
    expect(listTypes(editor)).toEqual(['audio', 'heading', 'taskList', 'paragraph'])
    expect(streamAiChat.mock.calls[0]?.[0]).toMatchObject({ provider: 'anthropic', modelId: 'a', messages: [{ role: 'system' }, { role: 'user' }] })
})
