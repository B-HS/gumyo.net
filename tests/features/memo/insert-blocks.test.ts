import { afterEach, describe, expect, test } from 'bun:test'
import { Editor, type JSONContent } from '@tiptap/core'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { createFileBlock } from '@entities/memo/file/create-file-block'
import { insertBlocks } from '@features/memo/attachment/insert-blocks'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const paragraph = (text = ''): JSONContent => ({ type: 'paragraph', content: text === '' ? [] : [{ type: 'text', text }] })
const IMAGE = { type: 'image', attrs: { fileId: 'photo' } }

const editors: Editor[] = []

const createEditor = (content: JSONContent[]) => {
    const editor = new Editor({ element: document.createElement('div'), extensions: [...BODY_SCHEMA_EXTENSIONS], content: { type: 'doc', content } })
    editors.push(editor)
    return editor
}

const listTypes = (editor: Editor) => editor.getJSON().content.map(({ type }) => type)

const createInfo = (changes: Partial<MemoFileInfo>): MemoFileInfo => ({
    kind: 'file',
    name: 'report.zip',
    mimeType: null,
    sizeBytes: 1,
    width: null,
    height: null,
    durationMs: null,
    ...changes,
})

afterEach(() => editors.splice(0).forEach((editor) => editor.destroy()))

describe('파일에 맞는 블록', () => {
    test.each([
        ['사진', createInfo({ kind: 'image', width: 100, height: 50 }), IMAGE],
        ['열지 못하는 사진', createInfo({ kind: 'image', name: 'a.heic' }), { type: 'file', attrs: { fileId: 'photo', name: 'a.heic' } }],
        ['영상', createInfo({ kind: 'video' }), { type: 'video', attrs: { fileId: 'photo' } }],
        ['소리', createInfo({ kind: 'audio' }), { type: 'audio', attrs: { fileId: 'photo' } }],
        ['PDF', createInfo({ kind: 'pdf', name: 'a.pdf' }), { type: 'file', attrs: { fileId: 'photo', name: 'a.pdf' } }],
    ])('%s', (_name, info, block) => {
        expect(createFileBlock('photo', info)).toEqual(block)
    })
})

describe('넣는 자리', () => {
    test('빈 줄이면 그 줄을 대신하고, 그 아래에 쓸 줄을 남긴다', () => {
        const editor = createEditor([paragraph()])
        expect(insertBlocks(editor, [IMAGE])).toBe(true)
        expect(listTypes(editor)).toEqual(['image', 'paragraph'])
        editor.commands.insertContent('다음 줄')
        expect(editor.getJSON().content[1]).toMatchObject({ type: 'paragraph', content: [{ text: '다음 줄' }] })
    })

    test('글이 있는 줄이면 그 아래에 넣는다', () => {
        const editor = createEditor([paragraph('하나'), paragraph('둘')])
        editor.commands.setTextSelection(2)
        insertBlocks(editor, [IMAGE, IMAGE])
        expect(listTypes(editor)).toEqual(['paragraph', 'image', 'image', 'paragraph'])
    })

    test('끌어다 놓은 자리에 넣는다', () => {
        const editor = createEditor([paragraph('하나'), paragraph('둘')])
        insertBlocks(editor, [IMAGE], 0)
        expect(listTypes(editor)).toEqual(['image', 'paragraph', 'paragraph'])
    })

    test('목록 안에서도 글을 잃지 않는다', () => {
        const editor = createEditor([{ type: 'bulletList', content: [{ type: 'listItem', content: [paragraph('하나')] }] }])
        editor.commands.setTextSelection(4)
        expect(insertBlocks(editor, [IMAGE])).toBe(true)
        expect(editor.getText()).toContain('하나')
        expect(JSON.stringify(editor.getJSON())).toContain('"photo"')
    })

    test('읽기만 할 때는 넣지 않는다', () => {
        const editor = createEditor([paragraph()])
        editor.setEditable(false)
        expect(insertBlocks(editor, [IMAGE])).toBe(false)
        expect(listTypes(editor)).toEqual(['paragraph'])
    })
})
