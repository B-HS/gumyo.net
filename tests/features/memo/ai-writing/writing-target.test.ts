import { afterEach, describe, expect, test } from 'bun:test'
import { Editor, type JSONContent } from '@tiptap/core'
import { createLineMessages, listLines, readLineAnswer } from '@features/memo/ai-writing/line-suggestions'
import { insertAnswer, readWritingTarget, replaceTarget } from '@features/memo/ai-writing/writing-target'
import { createWritingMessages } from '@features/memo/ai-writing/writing-task'
import { createBlockSelection } from '@features/memo/body-editor/block-selection'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const editors = new Set<Editor>()
const open = (content: JSONContent[]) => {
    const editor = new Editor({ element: document.createElement('div'), extensions: [...BODY_SCHEMA_EXTENSIONS], content: { type: 'doc', content } })
    editors.add(editor)
    return editor
}
const line = (text: string, id?: string): JSONContent => ({ type: 'paragraph', attrs: { id }, content: [{ type: 'text', text }] })
const BOLD: JSONContent = { type: 'text', text: '동쪽 해안', marks: [{ type: 'bold' }] }
const read = (editor: Editor) => editor.getText({ blockSeparator: '|' })

afterEach(() => {
    editors.forEach((editor) => editor.destroy())
    editors.clear()
})

describe('AI 가 쓸 글', () => {
    test('고른 글은 Markdown 으로 읽고, 고른 것이 없으면 메모 전체를 읽는다', () => {
        const editor = open([
            { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '첫날' }] },
            { type: 'paragraph', content: [BOLD, { type: 'text', text: '을 돈다' }] },
        ])
        expect(readWritingTarget(editor)).toMatchObject({ kind: 'memo', markdown: '## 첫날\n\n**동쪽 해안**을 돈다' })
        editor.commands.setTextSelection({ from: 5, to: 10 })
        expect(readWritingTarget(editor)).toMatchObject({ kind: 'text', markdown: '**동쪽 해안**' })
    })

    test('줄의 일부를 바꾸면 앞뒤 글은 그대로 이어진다', async () => {
        const editor = open([line('내일 동쪽 해안을 돈다'), line('끝')])
        editor.commands.setTextSelection({ from: 4, to: 9 })
        expect(await replaceTarget(editor, readWritingTarget(editor), '**서쪽 숲**')).toBe(true)
        expect(read(editor)).toBe('내일 서쪽 숲을 돈다|끝')
    })

    test('고른 블록을 여러 블록으로 바꾸고, 그 사이에 글이 바뀌었으면 바꾸지 않는다', async () => {
        const editor = open([line('하나'), line('둘'), line('셋')])
        editor.view.dispatch(editor.state.tr.setSelection(createBlockSelection(editor.state.doc, 0, 4)))
        const target = readWritingTarget(editor)
        expect(target).toMatchObject({ kind: 'blocks', markdown: '하나\n\n둘' })
        expect(await replaceTarget(editor, target, '- 가\n- 나')).toBe(true)
        expect(editor.getJSON().content.map(({ type }) => type)).toEqual(['bulletList', 'paragraph'])
        expect(await replaceTarget(editor, target, '다시')).toBe(false)
    })

    test('고른 글이 있으면 그 아래에 넣는다', async () => {
        const editor = open([line('하나'), line('둘')])
        editor.commands.setTextSelection({ from: 1, to: 3 })
        await insertAnswer(editor, readWritingTarget(editor), '요약')
        expect(read(editor)).toBe('하나|요약|둘')
    })
})

test('메모의 글은 재료로만 보내고, 이어 쓸 때는 끝부분을 보낸다', () => {
    const [rules, request] = createWritingMessages('proofread', '글', '')
    expect(rules?.role).toBe('system')
    expect(request?.content).toEndWith('<text>\n글\n</text>')
    expect(createWritingMessages('ask', '', '목록을 써 줘')[1]?.content).toBe('목록을 써 줘')
    expect(createWritingMessages('continue', `${'가'.repeat(100_000)}끝`, '')[1]?.content).toContain('끝\n</text>')
})

test('줄마다 번호를 붙여 보내고, 바뀐 줄만 제안으로 읽는다', () => {
    const editor = open([
        line('맞춤뻡이 틀린 줄', 'a'),
        line('맞는 줄', 'b'),
        {
            type: 'paragraph',
            attrs: { id: 'c' },
            content: [
                { type: 'text', text: '언급 ' },
                { type: 'pageMention', attrs: { pageId: 'p' } },
            ],
        },
        { type: 'codeBlock', attrs: { id: 'd' }, content: [{ type: 'text', text: 'let a' }] },
    ])
    const lines = listLines(editor)
    expect(createLineMessages(lines)[1]?.content).toBe('[1] 맞춤뻡이 틀린 줄\n[2] 맞는 줄')
    expect(readLineAnswer(lines, '[1] 맞춤법이 틀린 줄\n[2] 맞는 줄\n[9] 없는 줄\n설명')).toEqual([
        { blockId: 'a', before: '맞춤뻡이 틀린 줄', after: '맞춤법이 틀린 줄' },
    ])
    expect(readLineAnswer(lines, 'OK')).toEqual([])
})
