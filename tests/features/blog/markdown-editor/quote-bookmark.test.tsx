import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState, type FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { MarkdownEditor } from '@features/blog/markdown-editor/markdown-editor.client'
import { readEditorText } from '@features/blog/markdown-editor/read-editor-text'
import { getSelectionOffsets } from '@features/blog/markdown-editor/get-selection-offsets'
import { setSelectionOffsets } from '@features/blog/markdown-editor/set-selection-offsets'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const ARTICLE = { id: 7, title: '새 [기사]', sourceValue: 'https://news.hada.io/rss/news', publishedAt: null }
const BODY = { title: ARTICLE.title, url: 'https://news.hada.io/topic?id=7', content: '<p>첫 문장이다.</p>' }
const QUOTE = '> [새 \\[기사\\]](https://news.hada.io/topic?id=7 "bookmark")\n>\n> 첫 문장이다.'
const COMMAND = '내 북마크에서 인용하기'

const start = (initialValue = '') => {
    stubHub(({ path }) => createDataResponse(path.startsWith('/api/trender/bookmarks') ? { articles: [ARTICLE], nextCursor: null } : BODY))
    const Harness: FC = () => {
        const [value, setValue] = useState(initialValue)
        return (
            <TooltipProvider>
                <MarkdownEditor id='body' value={value} onChange={setValue} uploadImage={mock()} />
            </TooltipProvider>
        )
    }
    render(<Harness />, { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) })
}

const getBody = () => screen.getByRole('textbox', { name: '본문', hidden: true })
const readBody = () => readEditorText(getBody())
const type = (text: string, caret = text.length) =>
    act(() => {
        getBody().focus()
        getBody().textContent = text
        setSelectionOffsets(getBody(), { start: caret, end: caret })
        fireEvent.input(getBody())
    })
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const pickArticle = async () => {
    await press(await screen.findByRole('button', { name: /새 \[기사\]/ }))
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0))
}

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('내 북마크에서 인용하기', () => {
    test('빗금 메뉴로 고른 북마크가 인용으로 들어가고 커서는 그 아래에 있다', async () => {
        start()
        type('앞의 글\n/북마크')
        expect(screen.getAllByRole('option').map(({ textContent }) => textContent)).toEqual([COMMAND])
        await act(async () => fireEvent.keyDown(getBody(), { key: 'Enter' }))
        expect(readBody()).toBe('앞의 글\n')

        await pickArticle()
        const text = `앞의 글\n\n${QUOTE}\n\n`
        expect(readBody()).toBe(text)
        expect(document.activeElement === getBody()).toBe(true)
        expect(getSelectionOffsets(getBody())).toEqual({ start: text.length, end: text.length })

        fireEvent.keyDown(getBody(), { key: 'z', ctrlKey: true })
        expect(readBody()).toBe('앞의 글\n')
    })

    test('도구 줄의 단추는 커서가 있던 자리에 넣는다', async () => {
        start('앞\n\n뒤')
        act(() => {
            getBody().focus()
            setSelectionOffsets(getBody(), { start: 1, end: 1 })
        })
        await press(screen.getByRole('button', { name: COMMAND }))
        await pickArticle()
        expect(readBody()).toBe(`앞\n\n${QUOTE}\n\n뒤`)
    })

    test.each(['1/2', '/usr', '```\n/', '글/'])('%p 에서는 메뉴가 나오지 않는다', (text) => {
        start()
        type(text)
        expect(screen.queryAllByRole('option')).toHaveLength(0)
    })

    test('Esc 는 메뉴만 닫고 쓴 글은 남긴다', () => {
        start()
        type('/')
        expect(screen.getAllByRole('option')).toHaveLength(1)
        act(() => void fireEvent.keyDown(getBody(), { key: 'Escape' }))
        expect([screen.queryAllByRole('option').length, readBody()]).toEqual([0, '/'])
    })
})
