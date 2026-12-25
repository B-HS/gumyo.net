import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { AiMessageScroller } from '@features/mail/ai-messages/ai-message-scroller'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const VIEW_HEIGHT = 200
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

const getViewport = () => screen.getByRole('log', { name: 'Conversation' })
const getButton = () => screen.getByText('Scroll to latest').closest('button')
const isButtonShown = () => getButton()?.getAttribute('data-active') === 'true'

const grow = (height: number) => {
    contentHeight = height
    act(() => sizeListeners.forEach((listener) => listener()))
}

const scrollTo = (top: number) => {
    getViewport().scrollTop = top
    fireEvent.scroll(getViewport())
}

const renderScroller = () => {
    const getElement = (questionCount: number) => (
        <AiMessageScroller label='Conversation' questionCount={questionCount} isStreaming={false}>
            <p>Hello</p>
        </AiMessageScroller>
    )
    const { rerender } = render(getElement(1), { wrapper: MailIntlWrapper })
    return (questionCount: number) => rerender(getElement(questionCount))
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

describe('AiMessageScroller', () => {
    test('끝에서 시작해 늘어나는 답변을 따라가고 버튼을 숨긴다', () => {
        renderScroller()
        expect(getViewport().scrollTop).toBe(1000)
        grow(1400)
        expect(getViewport().scrollTop).toBe(1400)
        expect(isButtonShown()).toBe(false)
        expect(getButton()?.hasAttribute('inert')).toBe(true)
    })

    test('위를 읽는 중이면 그대로 두고 버튼을 보인다', () => {
        renderScroller()
        scrollTo(300)
        grow(1400)
        expect(getViewport().scrollTop).toBe(300)
        expect(isButtonShown()).toBe(true)
    })

    test('버튼을 누르면 끝으로 가고 가는 동안 늘어난 답변도 따라간다', () => {
        renderScroller()
        scrollTo(300)
        const scrollToEnd = spyOn(getViewport(), 'scrollTo').mockImplementation(() => {})
        fireEvent.click(screen.getByRole('button', { name: 'Scroll to latest' }))
        expect(scrollToEnd).toHaveBeenCalledWith({ top: 1000, behavior: 'smooth' })

        scrollTo(500)
        grow(1400)
        expect(getViewport().scrollTop).toBe(1400)
        expect(isButtonShown()).toBe(false)
    })

    test('위를 읽다가 질문을 보내면 끝으로 간다', () => {
        const update = renderScroller()
        scrollTo(300)
        update(2)
        expect(getViewport().scrollTop).toBe(1000)
        expect(isButtonShown()).toBe(false)
    })
})
