import { afterEach, expect, test } from 'bun:test'
import { Editor } from '@tiptap/core'
import { FIRST_LINES, type FirstLine } from '@entities/memo/settings/settings.schema'
import { startText } from '@features/memo/body-editor/start-text'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const editors = new Set<Editor>()

afterEach(() => {
    editors.forEach((editor) => editor.destroy())
    editors.clear()
})

const readFirst = (firstLine: FirstLine, ...content: object[]) => {
    const editor = new Editor({
        element: document.createElement('div'),
        extensions: [...BODY_SCHEMA_EXTENSIONS],
        content: { type: 'doc', content: content.length === 0 ? [{ type: 'paragraph' }] : content },
    })
    editors.add(editor)
    startText(editor, firstLine)
    const { type, attrs } = editor.state.doc.child(0)
    return type.name === 'heading' ? `heading ${attrs.level}` : type.name
}

test('빈 본문은 고른 모양의 줄로 시작한다', () => {
    expect(FIRST_LINES.map((line) => readFirst(line))).toEqual(['paragraph', 'heading 1', 'heading 2', 'paragraph'])
})

test('글이 있으면 첫 줄을 바꾸지 않는다', () => {
    expect(readFirst('heading', { type: 'paragraph', content: [{ type: 'text', text: '남은 일' }] })).toBe('paragraph')
})
