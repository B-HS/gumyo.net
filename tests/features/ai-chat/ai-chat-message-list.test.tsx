import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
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

describe('AiChatMessageList 의 끝으로 가는 버튼', () => {
    const labels = { ...LABELS, scrollToEnd: '맨 아래로' }
    const findButton = () => screen.queryByRole('button', { name: '맨 아래로', hidden: true })

    test('문구를 넘긴 화면에만 있고 끝에서는 숨는다', () => {
        renderList()
        expect(findButton()).toBeNull()

        cleanup()
        renderList({ labels })
        expect(findButton()?.hasAttribute('inert')).toBe(true)

        scrollTo(300)
        expect(findButton()?.hasAttribute('inert')).toBe(false)
    })

    test('누르면 끝으로 가고 가는 동안 늘어난 답변도 따라간다', () => {
        renderList({ labels })
        scrollTo(300)
        const scrollToPosition = mock()
        getList().scrollTo = scrollToPosition
        fireEvent.click(screen.getByRole('button', { name: '맨 아래로' }))
        expect(scrollToPosition).toHaveBeenCalledWith({ top: 1000, behavior: 'smooth' })

        grow(1400)
        expect(getList().scrollTop).toBe(1400)
    })
})

describe('AiChatMessageList 의 답변 버튼', () => {
    const labels = { ...LABELS, answerActions: { copy: '복사', copied: '복사함', copyFailed: '복사 실패', regenerate: '다시 답하기' } }
    const second: AiChatMessageItem[] = [
        { id: 'q2', role: 'user', content: '둘째 질문' },
        { id: 'a2', role: 'assistant', content: '둘째 답변' },
    ]

    test('답변마다 복사가 있고 다시 답하기는 마지막 답변에만 있다', () => {
        const onRegenerate = mock()
        renderList({ messages: [QUESTION, ANSWER, ...second], labels, onRegenerate })

        expect(screen.getAllByRole('button', { name: '복사' })).toHaveLength(2)
        fireEvent.click(screen.getByRole('button', { name: '다시 답하기' }))
        expect(onRegenerate).toHaveBeenCalledTimes(1)
    })

    test('쓰는 중인 답변과 질문에는 버튼이 없다', () => {
        renderList({ messages: [QUESTION, ANSWER], labels, isStreaming: true, onRegenerate: mock() })
        expect(screen.queryAllByRole('button')).toEqual([])
    })

    test('답변의 원래 글을 복사하고 결과를 알린다', async () => {
        const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
        const showSuccess = spyOn(toast, 'success')
        renderList({ messages: [QUESTION, { ...ANSWER, content: '**첫** 답변' }], labels })
        fireEvent.click(screen.getByRole('button', { name: '복사' }))

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('복사함'))
        expect(writeText).toHaveBeenCalledWith('**첫** 답변')
        writeText.mockRestore()
        showSuccess.mockRestore()
    })
})

test('답변을 그리는 함수를 넘기면 질문은 그대로 두고 답변에만 쓴다', () => {
    renderList({ renderAnswer: (content) => <em>{content}</em> })
    expect(getList().querySelector('em')?.textContent).toBe('첫 답변')
    expect(getList().querySelectorAll('em')).toHaveLength(1)
})
