import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { InfiniteListEnd, type InfiniteListEndProps } from '@shared/ui/infinite-list-end'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const LABELS: InfiniteListEndProps['labels'] = {
    more: '더 불러오기',
    loading: '불러오는 중',
    loadingName: '다음 기사 불러오는 중',
    end: '마지막 기사입니다',
    errorTitle: '다음 기사를 불러오지 못했습니다',
    errorDescription: '이미 불러온 기사는 그대로 남아 있습니다.',
    retry: '다시 시도',
}

const observers: { callback: IntersectionObserverCallback; isConnected: boolean }[] = []

class ObserverStub implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly scrollMargin = ''
    readonly thresholds = []
    private readonly record: (typeof observers)[number]

    constructor(callback: IntersectionObserverCallback) {
        this.record = { callback, isConnected: true }
        observers.push(this.record)
    }

    observe() {}
    unobserve() {}
    disconnect() {
        this.record.isConnected = false
    }
    takeRecords() {
        return []
    }
}

const countActiveObservers = () => observers.filter(({ isConnected }) => isConnected).length

const renderEnd = (props: Partial<InfiniteListEndProps> = {}) => {
    const onLoadMore = mock()
    const createElement = (changes: Partial<InfiniteListEndProps> = {}) => (
        <InfiniteListEnd status='idle' hasMore labels={LABELS} onLoadMore={onLoadMore} {...props} {...changes} />
    )
    const { rerender } = render(createElement())
    return { onLoadMore, update: (changes: Partial<InfiniteListEndProps>) => act(async () => rerender(createElement(changes))) }
}

beforeEach(() => {
    observers.length = 0
    window.IntersectionObserver = ObserverStub
    globalThis.IntersectionObserver = ObserverStub
})

describe('InfiniteListEnd', () => {
    test('더 있으면 버튼, 불러오는 동안은 잠긴 버튼과 상태, 다 불러오면 끝 문구를 보인다', async () => {
        const { onLoadMore, update } = renderEnd()
        const button = screen.getByRole('button', { name: '더 불러오기' })
        expect(screen.getByRole('status').textContent).toBe('')
        fireEvent.click(button)
        expect(onLoadMore).toHaveBeenCalledTimes(1)

        await update({ status: 'loading' })
        expect(within(screen.getByRole('status')).getByText('다음 기사 불러오는 중').closest('[aria-hidden]')).toBeNull()
        expect([button.isConnected, button.getAttribute('aria-busy')]).toEqual([true, 'true'])
        fireEvent.click(button)
        expect(onLoadMore).toHaveBeenCalledTimes(1)

        await update({ hasMore: false })
        expect(screen.getByText('마지막 기사입니다')).toBeDefined()
        expect(screen.queryByRole('button')).toBeNull()
    })

    test.each([
        ['버튼', undefined],
        ['링크', '/log/page/2'],
    ])('키보드로 누른 %s 의 초점이 불러오는 동안 남고, 실패와 끝에서는 그 자리의 안내로 간다', async (_, nextHref) => {
        const { update } = renderEnd({ nextHref })
        const more = screen.getByRole(nextHref ? 'link' : 'button', { name: '더 불러오기' })
        focusByKeyboard(more)
        await update({ status: 'loading' })
        expect(document.activeElement === more).toBe(true)

        await update({ status: 'error' })
        expect(document.activeElement?.textContent).toBe('다시 시도')

        await update({ status: 'loading' })
        expect(document.activeElement?.getAttribute('aria-label')).toBe('더 불러오기')

        await update({ hasMore: false })
        expect(document.activeElement?.textContent).toBe('마지막 기사입니다')
    })

    test('초점이 다른 곳에 있으면 끝까지 불러와도 옮기지 않는다', async () => {
        const { update } = renderEnd()
        await update({ hasMore: false })

        expect(document.activeElement === document.body).toBe(true)
    })

    test('끝 문구 뒤에 받은 칸을 그리고 더 있을 때는 그리지 않는다', async () => {
        const { update } = renderEnd({ end: <time dateTime='2025-01-01'>2025.01.01</time> })
        expect(screen.queryByText('2025.01.01')).toBeNull()

        await update({ hasMore: false })
        expect(screen.getByText('2025.01.01').getAttribute('datetime')).toBe('2025-01-01')
        expect(screen.getByText('마지막 기사입니다').closest('p')?.textContent).toBe('마지막 기사입니다2025.01.01')
    })

    test('실패하면 안내와 다시 시도를 보인다', async () => {
        const { onLoadMore } = renderEnd({ status: 'error' })

        expect(screen.getByRole('alert').textContent).toContain('다음 기사를 불러오지 못했습니다')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
        expect(onLoadMore).toHaveBeenCalledTimes(1)
    })

    test('자동 불러오기는 쉬고 있고 더 있을 때만 걸고 실패한 뒤에는 걸지 않는다', async () => {
        const { update } = renderEnd({ isAutoLoaded: true })
        expect(countActiveObservers()).toBe(1)

        await update({ status: 'loading' })
        expect(countActiveObservers()).toBe(0)

        await update({ status: 'error' })
        expect(countActiveObservers()).toBe(0)

        await update({ status: 'idle' })
        expect(countActiveObservers()).toBe(1)

        await update({ status: 'idle', hasMore: false })
        expect(countActiveObservers()).toBe(0)
    })

    test('자동으로 부르지 않는 목록은 화면 끝을 살피지 않는다', () => {
        renderEnd()

        expect(observers.length).toBe(0)
    })

    test('다음 쪽 주소가 있으면 링크이고 그냥 누를 때만 이어 불러온다', () => {
        const { onLoadMore } = renderEnd({ nextHref: '/log/page/2' })
        const link = screen.getByRole('link', { name: '더 불러오기' })
        expect(link.getAttribute('href')).toBe('/log/page/2')

        const newTabClick = createEvent.click(link, { button: 0, metaKey: true })
        fireEvent(link, newTabClick)
        expect([newTabClick.defaultPrevented, onLoadMore.mock.calls.length]).toEqual([false, 0])

        const plainClick = createEvent.click(link, { button: 0 })
        fireEvent(link, plainClick)
        expect([plainClick.defaultPrevented, onLoadMore.mock.calls.length]).toEqual([true, 1])
    })
})
