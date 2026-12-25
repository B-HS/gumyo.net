import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { AiChatMessageItem } from '@features/ai-chat/ai-chat-message'
import { AiChatMessageList, type AiChatMessageListProps } from '@features/ai-chat/ai-chat-message-list'

const LABELS = { list: '대화 내용', pending: '생각하는 중', user: '나', assistant: 'AI', markdown: { checked: 'Done', unchecked: 'Not done' } }
const VIEW_HEIGHT = 200
const QUESTION: AiChatMessageItem = { id: 'q1', role: 'user', content: '첫 질문' }
const ANSWER: AiChatMessageItem = { id: 'a1', role: 'assistant', content: '첫 답변' }

const OriginalResizeObserver = globalThis.ResizeObserver
const sizeListeners = new Set<() => void>()
let contentHeight = 0

class FakeResizeObserver implements ResizeObserver {
    private readonly listener: () => void

    constructor(callback: ResizeObserverCallback) {
        this.listener = () => callback([], this)
    }

    observe() {
        sizeListeners.add(this.listener)
    }

    unobserve() {
        sizeListeners.delete(this.listener)
    }

    disconnect() {
        sizeListeners.delete(this.listener)
    }
}

const getList = () => screen.getByRole('log', { name: LABELS.list })
const grow = (height: number) => {
    contentHeight = height
    act(() => sizeListeners.forEach((listener) => listener()))
}
const scrollTo = (top: number) => {
    getList().scrollTop = top
    fireEvent.scroll(getList())
}
const renderList = (props: Partial<AiChatMessageListProps> = {}) => {
    const getElement = (nextProps: Partial<AiChatMessageListProps>) => (
        <AiChatMessageList messages={[QUESTION, ANSWER]} isPending={false} labels={LABELS} {...props} {...nextProps} />
    )
    const { rerender } = render(getElement({}))
    return (nextProps: Partial<AiChatMessageListProps>) => rerender(getElement(nextProps))
}

beforeEach(() => {
    contentHeight = 1000
    globalThis.ResizeObserver = FakeResizeObserver
    Object.defineProperties(HTMLDivElement.prototype, {
        scrollHeight: { configurable: true, get: () => contentHeight },
        clientHeight: { configurable: true, get: () => VIEW_HEIGHT },
    })
})

afterEach(() => {
    globalThis.ResizeObserver = OriginalResizeObserver
    Reflect.deleteProperty(HTMLDivElement.prototype, 'scrollHeight')
    Reflect.deleteProperty(HTMLDivElement.prototype, 'clientHeight')
    sizeListeners.clear()
})

describe('AiChatMessageList 의 상태', () => {
    test('대화도 대기도 오류도 없을 때만 빈 화면을 보인다', () => {
        const update = renderList({ messages: [], empty: <p>물어보세요</p> })
        expect(screen.queryByText('물어보세요')).not.toBeNull()

        update({ isPending: true })
        expect(screen.queryByText('물어보세요')).toBeNull()
        expect(getList().textContent).toBe('생각하는 중')

        update({ error: <p>실패</p> })
        expect(getList().textContent).toBe('실패')
    })

    test('보낸 쪽을 읽고 대기 표시의 그림은 읽지 않으며 오류는 끝에 온다', () => {
        renderList({ isPending: true, error: <p>실패</p> })

        expect(getList().textContent).toBe('나첫 질문AI첫 답변생각하는 중실패')
        expect(screen.queryByRole('status')).toBeNull()
    })

    test('답변의 체크리스트를 넘긴 문구로 읽는다', () => {
        renderList({ messages: [{ ...ANSWER, content: '- [x] first\n- [ ] second' }] })

        expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['Done: first', 'Not done: second'])
    })

    test('키보드로 스크롤할 수 있고 답변을 받는 동안은 다 받을 때까지 읽기를 미룬다', () => {
        const update = renderList({ isStreaming: true })
        expect([getList().tabIndex, getList().getAttribute('aria-busy')]).toEqual([0, 'true'])

        update({ isStreaming: false })
        expect(getList().hasAttribute('aria-busy')).toBe(false)
    })
})

describe('AiChatMessageList 의 스크롤', () => {
    test('끝을 보고 있으면 늘어난 내용을 따라간다', () => {
        renderList()
        expect(getList().scrollTop).toBe(1000)

        grow(1400)
        expect(getList().scrollTop).toBe(1400)
    })

    test('위를 읽는 중이면 그대로 두고 끝으로 돌아오면 다시 따라간다', () => {
        renderList()
        scrollTo(300)
        grow(1400)
        expect(getList().scrollTop).toBe(300)

        scrollTo(1400 - VIEW_HEIGHT)
        grow(1800)
        expect(getList().scrollTop).toBe(1800)
    })

    test('따라가는 사이에 내용이 더 늘어도 위로 올린 것으로 보지 않는다', () => {
        renderList()
        contentHeight = 1100
        fireEvent.scroll(getList())
        grow(1200)

        expect(getList().scrollTop).toBe(1200)
    })

    test('위를 읽다가 질문을 보내면 끝으로 간다', () => {
        const update = renderList()
        scrollTo(300)
        update({ messages: [QUESTION, ANSWER, { id: 'q2', role: 'user', content: '둘째 질문' }] })
        expect(getList().scrollTop).toBe(1000)

        scrollTo(300)
        update({ messages: [QUESTION, ANSWER, { id: 'q2', role: 'user', content: '둘째 질문' }, { ...ANSWER, id: 'a2' }] })
        expect(getList().scrollTop).toBe(300)
    })
})
