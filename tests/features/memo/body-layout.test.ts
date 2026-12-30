import { afterEach, describe, expect, test } from 'bun:test'
import { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { changeChecklists, hasChecklist, toggleItem } from '@features/memo/body-editor/checklists'
import { createFoldAll, createFoldPlugin, hasFoldable } from '@features/memo/body-editor/folded-headings'
import { addTab, changeTab, listTabs, openTab, renameTab, Tabs } from '@features/memo/body-layout/tabs'
import { changeColumns, countColumns, unwrapAt, wrapInCallout, wrapInColumns, wrapInTabs } from '@features/memo/body-layout/wrap-block'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const task = (text: string, checked = false, ...content: object[]) => ({ type: 'taskItem', attrs: { checked }, content: [p(text), ...content] })
const tasks = (...content: object[]) => ({ type: 'taskList', content })
const heading = (level: number, text: string) => ({ type: 'heading', attrs: { level, id: text }, content: [{ type: 'text', text }] })

const editors = new Set<Editor>()

const open = (...content: object[]) => {
    const editor = new Editor({
        element: document.createElement('div'),
        extensions: [...BODY_SCHEMA_EXTENSIONS, Tabs],
        content: { type: 'doc', content },
    })
    editors.add(editor)
    return editor
}

const SHORT_NAME: Record<string, string> = {
    taskList: 'tl',
    columnList: 'cols',
    column: 'c',
    tabList: 'tabs',
    tab: 't',
    callout: 'box',
    bulletList: 'ul',
}

const describeNode = (node: Node): string => {
    if (node.isTextblock) return node.textContent || '_'
    const children = node.children.map(describeNode).join(' ')
    if (node.type.name === 'doc' || node.type.name === 'listItem') return children
    if (node.type.name === 'taskItem') return `${node.attrs.checked === true ? 'x' : 'o'}[${children}]`
    return `${SHORT_NAME[node.type.name] ?? node.type.name}(${children})`
}
const show = ({ state }: Editor) => {
    state.doc.check()
    return describeNode(state.doc)
}

const putCursor = (editor: Editor, text: string) => {
    editor.state.doc.descendants((node, pos) => {
        if (node.isText && node.text === text) editor.commands.setTextSelection(pos + 1)
    })
}
const cursorText = ({ state }: Editor) => state.selection.$from.parent.textContent

afterEach(() => {
    editors.forEach((editor) => editor.destroy())
    editors.clear()
})

describe('단', () => {
    test('커서가 있는 블록이 첫 단이 되고, 목록은 통째로 들어간다', () => {
        const editor = open(p('앞'), {
            type: 'bulletList',
            content: [
                { type: 'listItem', content: [p('하나')] },
                { type: 'listItem', content: [p('둘')] },
            ],
        })
        putCursor(editor, '둘')
        editor.view.dispatch(wrapInColumns(editor.state, 3))
        expect(show(editor)).toBe('앞 cols(c(ul(하나 둘)) c(_) c(_))')
        expect(countColumns(editor.state)).toBe(3)
    })

    test('더하고 지우고, 둘에서 하나를 지우면 틀이 풀린다', () => {
        const editor = open({
            type: 'columnList',
            content: [
                { type: 'column', content: [p('가')] },
                { type: 'column', content: [p('나')] },
            ],
        })
        putCursor(editor, '가')
        editor.view.dispatch(changeColumns(editor.state, 'columnAdd'))
        expect(show(editor)).toBe('cols(c(가) c(_) c(나))')
        editor.view.dispatch(changeColumns(editor.state, 'columnRemove'))
        expect(show(editor)).toBe('cols(c(가) c(나))')
        putCursor(editor, '나')
        editor.view.dispatch(changeColumns(editor.state, 'columnRemove'))
        expect(show(editor)).toBe('가')
    })

    test('풀면 글이 차례대로 남는다', () => {
        const editor = open({
            type: 'columnList',
            content: [
                { type: 'column', content: [p('가'), p('나')] },
                { type: 'column', content: [p('다')] },
            ],
        })
        putCursor(editor, '다')
        editor.view.dispatch(changeColumns(editor.state, 'columnUnwrap'))
        expect(show(editor)).toBe('가 나 다')
    })

    test('표의 칸 안에서는 그 칸의 글만 감싼다', () => {
        const editor = open({ type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [p('칸')] }] }] })
        putCursor(editor, '칸')
        editor.view.dispatch(wrapInCallout(editor.state))
        expect(show(editor)).toBe('table(tableRow(tableCell(box(칸))))')
    })
})

describe('탭', () => {
    const openTabs = () => {
        const editor = open(p('앞'), p('첫'))
        putCursor(editor, '첫')
        editor.view.dispatch(wrapInTabs(editor.state))
        const pos = editor.state.doc.child(0).nodeSize
        const list = () => {
            const node = editor.state.doc.nodeAt(pos)
            if (node === null) throw new Error('no tabs')
            return listTabs(node)
        }
        const listShown = () => [...editor.view.dom.querySelectorAll('[role=tabpanel]:not(.is-closed-tab)')].map((panel) => panel.textContent)
        return { editor, pos, list, listShown }
    }

    test('누른 탭과 커서가 간 탭 하나만 보인다', () => {
        const { editor, pos, list, listShown } = openTabs()
        expect(show(editor)).toBe('앞 tabs(t(첫) t(_))')
        expect(listShown()).toEqual(['첫'])
        editor.view.dispatch(openTab(editor.state.tr, pos, list()[1]!.id))
        editor.view.dispatch(editor.state.tr.insertText('둘'))
        expect(listShown()).toEqual(['둘'])
        putCursor(editor, '첫')
        expect(listShown()).toEqual(['첫'])
    })

    test('이름을 짓고, 더하고, 옮기고, 지우고, 푼다', () => {
        const { editor, pos, list, listShown } = openTabs()
        const [first, second] = list()
        editor.view.dispatch(renameTab(editor.state, pos, first!.id, '메뉴'))
        expect(list()[0]!.title).toBe('메뉴')
        editor.view.dispatch(addTab(editor.state, pos))
        editor.view.dispatch(editor.state.tr.insertText('셋'))
        expect(listShown()).toEqual(['셋'])
        editor.view.dispatch(changeTab(editor.state, pos, first!.id, 'tabRight'))
        expect(list().map(({ title }) => title)).toEqual(['', '메뉴', ''])
        editor.view.dispatch(changeTab(editor.state, pos, second!.id, 'tabRemove'))
        expect(show(editor)).toBe('앞 tabs(t(첫) t(셋))')
        expect(listShown()).toEqual(['첫'])
        editor.view.dispatch(unwrapAt(editor.state.tr, pos))
        expect(show(editor)).toBe('앞 첫 셋')
    })
})

describe('체크리스트', () => {
    test('커서가 있는 목록만 바꾸고, 밖에 있으면 메모의 목록을 모두 바꾼다', () => {
        const editor = open(tasks(task('가'), task('나', false, tasks(task('나1')))), p('사이'), tasks(task('다')))
        putCursor(editor, '나1')
        editor.view.dispatch(changeChecklists(editor.state, 'checkAll'))
        expect(show(editor)).toBe('tl(x[가] x[나 tl(x[나1])]) 사이 tl(o[다])')
        putCursor(editor, '사이')
        editor.view.dispatch(changeChecklists(editor.state, 'uncheckAll'))
        expect(show(editor)).toBe('tl(o[가] o[나 tl(o[나1])]) 사이 tl(o[다])')
        expect(cursorText(editor)).toBe('사이')
    })

    test('체크한 것을 아래로 모으고, 지우고, 다 지우면 빈 줄이 남는다', () => {
        const editor = open(tasks(task('가', true), task('나', false, tasks(task('나1', true), task('나2'))), task('다', true)))
        editor.view.dispatch(changeChecklists(editor.state, 'moveChecked'))
        expect(show(editor)).toBe('tl(o[나 tl(o[나2] x[나1])] x[가] x[다])')
        editor.view.dispatch(changeChecklists(editor.state, 'removeChecked'))
        expect(show(editor)).toBe('tl(o[나 tl(o[나2])])')
        editor.view.dispatch(changeChecklists(editor.state, 'checkAll'))
        editor.view.dispatch(changeChecklists(editor.state, 'removeChecked'))
        expect(show(editor)).toBe('_')
        expect(hasChecklist(editor.state.doc)).toBe(false)
    })

    test('저절로 내리면 체크한 항목이 내려가고 커서가 따라간다', () => {
        const editor = open(tasks(task('가'), task('나'), task('다', true)))
        putCursor(editor, '가')
        editor.view.dispatch(toggleItem(editor.state, 1, true))
        expect(show(editor)).toBe('tl(o[나] x[가] x[다])')
        expect(cursorText(editor)).toBe('가')
        const pos = editor.state.selection.$from.before(2)
        editor.view.dispatch(toggleItem(editor.state, pos, true))
        expect(show(editor)).toBe('tl(o[나] o[가] x[다])')
    })
})

test('모두 접고 모두 편다', () => {
    const editor = open(heading(1, '가'), p('글'), heading(2, '나'), heading(1, '다'), p('끝'))
    const folded: string[][] = []
    editor.registerPlugin(createFoldPlugin([], (ids) => folded.push([...ids])))
    expect(hasFoldable(editor.state.doc)).toBe(true)
    putCursor(editor, '끝')
    editor.view.dispatch(createFoldAll(editor.state, true))
    expect(cursorText(editor)).toBe('다')
    editor.view.dispatch(createFoldAll(editor.state, false))
    expect(folded).toEqual([['가', '다'], []])
})
