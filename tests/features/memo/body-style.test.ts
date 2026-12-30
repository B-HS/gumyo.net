import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { Editor, type JSONContent } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { readMarkerColor, keepMarkerColor } from '@features/memo/body-style/marker-color'
import {
    clearStyle,
    copyStyle,
    pasteStyle,
    readTextStyle,
    setAlign,
    setLetterStyle,
    setListStyle,
    setMarker,
    setPaint,
} from '@features/memo/body-style/text-style'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const paragraph = (text: string, marks?: object[]) => ({ type: 'paragraph', content: [{ type: 'text', text, marks }] })
const item = (text: string) => ({ type: 'listItem', content: [paragraph(text)] })
const cell = (text: string) => ({ type: 'tableCell', content: [paragraph(text)] })

const editors = new Set<Editor>()

const open = (...content: object[]) => {
    const editor = new Editor({ element: document.createElement('div'), extensions: [...BODY_SCHEMA_EXTENSIONS], content: { type: 'doc', content } })
    editors.add(editor)
    return editor
}

const findText = ({ state: { doc } }: Editor, text: string) => {
    const place = { pos: -1 }
    doc.descendants((node, pos) => {
        const index = node.isText ? (node.text ?? '').indexOf(text) : -1
        if (index >= 0 && place.pos < 0) place.pos = pos + index
    })
    return place.pos
}

const choose = (editor: Editor, text: string) => {
    const from = findText(editor, text)
    editor.commands.setTextSelection({ from, to: from + text.length })
}

const putCursor = (editor: Editor, text: string) => editor.commands.setTextSelection(findText(editor, text) + 1)

const listLetters = (content: JSONContent[] = []): readonly string[] =>
    content.flatMap(({ text, marks = [], content: children }) =>
        text === undefined ? listLetters(children) : [`${text}:${marks.map(({ type, attrs = {} }) => `${type}${JSON.stringify(attrs)}`).join('+')}`],
    )

beforeEach(() => window.localStorage.clear())

afterEach(() => {
    editors.forEach((editor) => editor.destroy())
    editors.clear()
})

describe('글자', () => {
    test('고른 글자에 색과 글꼴이 겹쳐 남고, 모두 풀면 표시가 사라진다', () => {
        const editor = open(paragraph('오늘 배포한다'))
        choose(editor, '배포')
        setLetterStyle(editor, { color: 'red' })
        setLetterStyle(editor, { fontFamily: 'serif' })
        expect(readTextStyle(editor)).toMatchObject({ ink: 'red', font: 'serif', size: null })
        expect(editor.getHTML()).toContain('<span data-ink="red" data-font="serif">배포</span>')

        setLetterStyle(editor, { color: null, fontFamily: null })
        expect(editor.getHTML()).not.toContain('span')
    })

    test('여러 글자를 골라 색을 바꿔도 저마다의 크기는 그대로다', () => {
        const editor = open({
            type: 'paragraph',
            content: [
                { type: 'text', text: '큰', marks: [{ type: 'textStyle', attrs: { fontSize: '24px' } }] },
                { type: 'text', text: '작은' },
            ],
        })
        editor.commands.selectAll()
        setLetterStyle(editor, { color: 'blue' })
        expect(listLetters(editor.getJSON().content)).toEqual([
            '큰:textStyle{"color":"blue","fontFamily":null,"fontSize":"24px"}',
            '작은:textStyle{"color":"blue","fontFamily":null,"fontSize":null}',
        ])
    })

    test('고르지 않았으면 다음에 쓰는 글자부터 바뀐다', () => {
        const editor = open(paragraph('가'))
        editor.commands.setTextSelection(2)
        setLetterStyle(editor, { fontSize: '18px' })
        editor.view.dispatch(editor.state.tr.insertText('나'))
        expect(editor.getHTML()).toContain('가<span data-size="18px">나</span>')
    })

    test('다른 프로그램이 넣은 색은 보이지 않아도 남는다', () => {
        const editor = open(paragraph('가', [{ type: 'textStyle', attrs: { color: '#ff0000' } }]))
        choose(editor, '가')
        expect(readTextStyle(editor).ink).toBeNull()
        setLetterStyle(editor, { fontFamily: 'mono' })
        expect(listLetters(editor.getJSON().content)).toEqual(['가:textStyle{"color":"#ff0000","fontFamily":"mono","fontSize":null}'])
    })

    test('형광펜은 색을 바꾸고 지울 수 있고, 마지막에 고른 색을 기억한다', () => {
        const editor = open(paragraph('여기를 본다'))
        choose(editor, '여기')
        setMarker(editor, 'green')
        expect(editor.getHTML()).toContain('<mark data-paint="green">여기</mark>')
        setMarker(editor, null)
        expect(editor.getHTML()).not.toContain('mark')
        expect(readMarkerColor()).toBe('yellow')
        keepMarkerColor('green')
        expect(readMarkerColor()).toBe('green')
    })
})

describe('줄과 칸', () => {
    test('정렬은 고른 줄 모두에 들어간다', () => {
        const editor = open(paragraph('첫 줄'), paragraph('둘째 줄'), paragraph('셋째 줄'))
        editor.commands.setTextSelection({ from: 1, to: findText(editor, '둘째') + 1 })
        setAlign(editor, 'center')
        expect(editor.getJSON().content?.map(({ attrs }) => attrs?.textAlign)).toEqual(['center', 'center', null])
    })

    test('목록에서는 항목이, 표에서는 칸이 색을 받는다', () => {
        const editor = open(
            { type: 'bulletList', content: [item('하나'), item('둘')] },
            { type: 'table', content: [{ type: 'tableRow', content: [cell('왼쪽'), cell('오른쪽')] }] },
        )
        putCursor(editor, '둘')
        setPaint(editor, 'yellow')
        putCursor(editor, '왼쪽')
        setPaint(editor, 'blue')
        expect(readTextStyle(editor).paint).toBe('blue')
        const html = editor.getHTML()
        expect(html).toMatch(/<li[^>]*data-paint="yellow"[^>]*><p>둘/)
        expect(html).toMatch(/<td[^>]*data-paint="blue"[^>]*><p>왼쪽/)
        expect(html.match(/data-paint/g)).toHaveLength(2)
    })

    test('목록의 모양은 가장 안쪽 목록에 들어간다', () => {
        const editor = open({
            type: 'orderedList',
            content: [{ type: 'listItem', content: [paragraph('겉'), { type: 'bulletList', content: [item('속')] }] }],
        })
        putCursor(editor, '속')
        expect(readTextStyle(editor).list).toEqual({ type: 'bulletList', style: null })
        setListStyle(editor, 'dash')
        expect(editor.getHTML()).toContain('<ul data-list-style="dash">')
        expect(editor.getHTML()).toMatch(/<ol(?![^>]*data-list-style)/)
    })
})

describe('모양 복사', () => {
    test('글자와 줄의 모양을 다른 줄에 붙이고 링크는 남긴다', () => {
        const link = { type: 'link', attrs: { href: 'https://example.com' } }
        const editor = open(
            { type: 'heading', attrs: { level: 2, textAlign: 'center' }, content: [{ type: 'text', text: '제목', marks: [{ type: 'bold' }] }] },
            paragraph('주소', [link, { type: 'italic' }]),
        )
        choose(editor, '제목')
        copyStyle(editor)
        putCursor(editor, '주소')
        expect(pasteStyle(editor)).toBe(true)
        const second = editor.getJSON().content?.[1]
        expect(second).toMatchObject({ type: 'heading', attrs: { level: 2, textAlign: 'center' } })
        expect(second?.content?.[0]?.marks?.map(({ type }) => type).toSorted()).toEqual(['bold', 'link'])
    })

    test('꾸밈을 지우면 글과 링크만 남는다', () => {
        const editor = open(paragraph('주소', [{ type: 'link', attrs: { href: 'https://example.com' } }, { type: 'bold' }, { type: 'highlight' }]))
        putCursor(editor, '주소')
        setAlign(editor, 'right')
        setPaint(editor, 'red')
        clearStyle(editor)
        expect(editor.getJSON().content?.[0]?.content?.[0]?.marks?.map(({ type }) => type)).toEqual(['link'])
        expect(editor.getHTML()).not.toMatch(/data-(align|paint)/)
    })
})

test('앱 안에서 복사한 글은 꾸밈을 지키고, 다른 곳의 글은 색을 들여오지 않는다', () => {
    const editor = open(paragraph('가'))
    editor.commands.selectAll()
    editor.view.pasteHTML('<p data-align="center" data-paint="blue"><span data-ink="red">빨강</span></p>')
    expect(editor.getJSON().content?.[0]).toMatchObject({ attrs: { textAlign: 'center', background: 'blue' } })
    expect(editor.getHTML()).toContain('<span data-ink="red">빨강</span>')

    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.atEnd(editor.state.doc)))
    editor.view.pasteHTML('<p style="text-align:center"><span style="color:#f00;font-size:30px">밖</span></p>')
    expect(editor.getHTML()).toContain('밖')
    expect(editor.getHTML()).not.toContain('style=')
})
