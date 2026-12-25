import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import {
    notifyStoredValue,
    readStoredValue,
    removeStoredValue,
    subscribeStoredValue,
    useStoredValue,
    writeStoredValue,
} from '@shared/hooks/use-stored-value'

const KEY = 'stored-value-test'
const OTHER_KEY = 'stored-value-test-other'

const browserStorage = window.localStorage

const replaceStorage = (getStorage: () => unknown) => Object.defineProperty(window, 'localStorage', { configurable: true, get: getStorage })

const restoreStorage = () => replaceStorage(() => browserStorage)

const throwStorageError = () => {
    throw new DOMException('저장할 수 없다')
}

const blockStorage = () => replaceStorage(throwStorageError)

const fillStorage = () =>
    replaceStorage(() => ({
        getItem: (key: string) => browserStorage.getItem(key),
        removeItem: (key: string) => browserStorage.removeItem(key),
        setItem: throwStorageError,
    }))

const notifyFromOtherTab = (key: string | null) => act(() => window.dispatchEvent(new StorageEvent('storage', { key })))

beforeEach(() => {
    browserStorage.clear()
    ;[KEY, OTHER_KEY].forEach(removeStoredValue)
})

afterEach(restoreStorage)

describe('writeStoredValue', () => {
    test('저장하면 true 이고 같은 탭의 화면에 알린다', () => {
        const { result } = renderHook(() => useStoredValue(KEY))
        expect(result.current).toBeNull()

        act(() => expect(writeStoredValue(KEY, 'reduced')).toBe(true))

        expect(result.current).toBe('reduced')
        expect(browserStorage.getItem(KEY)).toBe('reduced')
    })

    test('저장이 막히면 false 이고 이번 방문 동안 메모리의 값을 보인다', () => {
        blockStorage()
        const { result } = renderHook(() => useStoredValue(KEY))
        expect(result.current).toBeNull()

        act(() => expect(writeStoredValue(KEY, 'dismissed')).toBe(false))

        expect(result.current).toBe('dismissed')
        expect(browserStorage.getItem(KEY)).toBeNull()
    })

    test('용량이 차서 실패하면 저장소의 옛 값이 새 값을 가리지 않는다', () => {
        writeStoredValue(KEY, 'old')
        fillStorage()

        expect(writeStoredValue(KEY, 'new')).toBe(false)
        expect(readStoredValue(KEY)).toBe('new')
    })

    test('저장이 다시 되면 메모리의 값을 지운다', () => {
        fillStorage()
        writeStoredValue(KEY, 'memory')
        restoreStorage()

        expect(writeStoredValue(KEY, 'stored')).toBe(true)
        browserStorage.setItem(KEY, 'changed')

        expect(readStoredValue(KEY)).toBe('changed')
    })
})

describe('removeStoredValue', () => {
    test('저장한 값과 메모리의 값을 함께 지우고 알린다', () => {
        writeStoredValue(KEY, 'stored')
        fillStorage()
        writeStoredValue(KEY, 'memory')
        const { result } = renderHook(() => useStoredValue(KEY))
        expect(result.current).toBe('memory')

        act(() => removeStoredValue(KEY))

        expect(result.current).toBeNull()
        expect(browserStorage.getItem(KEY)).toBeNull()
    })

    test('저장소가 막혀도 오류를 던지지 않고 메모리의 값을 지운다', () => {
        blockStorage()
        writeStoredValue(KEY, 'memory')

        expect(() => removeStoredValue(KEY)).not.toThrow()
        expect(readStoredValue(KEY)).toBeNull()
    })
})

describe('useStoredValue', () => {
    test('hydration 중에는 받은 값을 쓰고 끝나면 저장한 값이다', () => {
        writeStoredValue(KEY, 'stored')
        const values: (string | null)[] = []
        renderHook(() => values.push(useStoredValue(KEY, 'server')), { hydrate: true })

        expect(values).toEqual(['server', 'stored'])
    })

    test('키가 바뀌면 그 키의 값을 돌려준다', () => {
        writeStoredValue(KEY, 'first')
        writeStoredValue(OTHER_KEY, 'second')
        const { result, rerender } = renderHook((key: string) => useStoredValue(key), { initialProps: KEY })
        expect(result.current).toBe('first')

        rerender(OTHER_KEY)

        expect(result.current).toBe('second')
    })

    test('다른 탭에서 바꾸거나 저장소를 비우면 따라 바뀐다', () => {
        const { result } = renderHook(() => useStoredValue(KEY))

        browserStorage.setItem(KEY, 'other-tab')
        notifyFromOtherTab(KEY)
        expect(result.current).toBe('other-tab')

        browserStorage.clear()
        notifyFromOtherTab(null)
        expect(result.current).toBeNull()
    })

    test('다른 탭의 새 값을 메모리의 옛 값이 가리지 않는다', () => {
        fillStorage()
        const { result } = renderHook(() => useStoredValue(KEY))
        act(() => writeStoredValue(KEY, 'memory'))
        expect(result.current).toBe('memory')

        browserStorage.setItem(KEY, 'other-tab')
        notifyFromOtherTab(KEY)

        expect(result.current).toBe('other-tab')
    })
})

describe('subscribeStoredValue', () => {
    test('자기 키의 변화만 받고 끊으면 받지 않는다', () => {
        const onChange = mock()
        const unsubscribe = subscribeStoredValue(KEY, onChange)

        notifyStoredValue(OTHER_KEY)
        notifyFromOtherTab(OTHER_KEY)
        expect(onChange).not.toHaveBeenCalled()

        notifyStoredValue(KEY)
        notifyFromOtherTab(KEY)
        notifyFromOtherTab(null)
        expect(onChange).toHaveBeenCalledTimes(3)

        unsubscribe()
        notifyStoredValue(KEY)
        notifyFromOtherTab(KEY)
        expect(onChange).toHaveBeenCalledTimes(3)
    })
})
