import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)
const CHOICE = { key: 'anthropic/a', label: 'Claude', choice: { provider: 'anthropic', modelId: 'a' } }
mock.module('@features/memo/ask/use-ai-choices', () => ({
    useAiChoices: () => ({ options: [CHOICE], chosen: CHOICE, isLoading: false, hasAny: true, choose: () => undefined }),
}))
const ai = await import('@entities/ai/ai.api')
const streamAiChat = mock<(request: { messages: { content: string }[] }, options: { onDelta: (text: string) => void }) => Promise<void>>()
mock.module('@entities/ai/ai.api', () => ({ ...ai, streamAiChat }))
mock.module('@features/memo/memo-store/use-memo-store', () => ({ useMemoState: () => ({ pages: new Map() }) }))
mock.module('@features/memo/body-editor/body-owner', () => ({ getBodyOwner: () => 'page' }))

const { render } = await import('@testing-library/react')
const { Editor } = await import('@tiptap/core')
const { BODY_SCHEMA_EXTENSIONS } = await import('@features/memo/body-schema/body-schema-extensions')
const { createAiBlock, readAiBlock } = await import('@entities/memo/body/ai-block')
const { writeMarkdown } = await import('@entities/memo/transfer/write-markdown')
const { AiBlock } = await import('@features/memo/ai-writing/ai-block')

const open = (data: { prompt: string; answer: string; madeAt: string | null }) => {
    const editor = new Editor({
        element: document.createElement('div'),
        extensions: [...BODY_SCHEMA_EXTENSIONS],
        content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '장보기 목록' }] }, createAiBlock(data)] },
    })
    const saved = mock()
    const node = editor.state.doc.child(1)
    render(
        <AiBlock
            data={readAiBlock(node.attrs)!}
            editor={editor as never}
            node={node}
            getPos={() => editor.state.doc.child(0).nodeSize}
            updateAttributes={saved}
            deleteNode={() => undefined}
        />,
    )
    return { editor, readSaved: () => saved.mock.calls.map(([attributes]) => readAiBlock(attributes as Record<string, unknown>)) }
}

afterEach(() => {
    cleanup()
    streamAiChat.mockReset()
})

test('할 말을 적으면 메모를 재료로 답을 받아 블록에 남긴다. 앞의 답은 재료로 쓰지 않는다', async () => {
    streamAiChat.mockImplementation(async (_request, { onDelta }) => onDelta('두부를 산다.'))
    const { readSaved } = open({ prompt: '', answer: '예전 답', madeAt: null })
    fireEvent.change(screen.getByRole('textbox', { name: 'AI에게 할 말' }), { target: { value: '요약해 줘' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '쓰기' })))
    const sent = streamAiChat.mock.calls[0]?.[0].messages[1]?.content ?? ''
    expect([sent.includes('장보기 목록'), sent.includes('예전 답')]).toEqual([true, false])
    expect(readSaved().at(-1)).toMatchObject({ prompt: '요약해 줘', answer: '두부를 산다.' })
})

test('본문 글로 바꾸면 블록 자리에 보통 글이 들어가고, 내보낼 때는 답이 글로 나간다', async () => {
    const { editor } = open({ prompt: '목록', answer: '- 두부\n- 파', madeAt: null })
    expect(writeMarkdown([createAiBlock({ prompt: '목록', answer: '- 두부', madeAt: null })])).toBe('- 두부\n')
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: 'AI 블록 메뉴' }), { key: 'Enter' }))
    await act(async () => fireEvent.click(await screen.findByRole('menuitem', { name: '본문 글로 바꾸기' })))
    await act(async () => Bun.sleep(50))
    expect(editor.getJSON().content.map(({ type }) => type)).toEqual(['paragraph', 'bulletList'])
})
