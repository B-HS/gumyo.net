import { afterEach, beforeEach, expect, jest, test } from 'bun:test'
import { downloadInFrame } from '@shared/lib/download-in-frame'

const REMOVE_DELAY_MS = 60_000

beforeEach(() => {
    jest.useFakeTimers()
})

afterEach(() => {
    jest.useRealTimers()
})

test('링크 없이 숨긴 iframe 에서 열고 60초 뒤에 뗀다', () => {
    downloadInFrame('about:blank')
    const frame = document.querySelector('iframe')

    expect([frame?.hidden, frame?.getAttribute('src')]).toEqual([true, 'about:blank'])
    expect(document.querySelector('a')).toBeNull()

    jest.advanceTimersByTime(REMOVE_DELAY_MS - 1)
    expect(frame?.isConnected).toBe(true)

    jest.advanceTimersByTime(1)
    expect(frame?.isConnected).toBe(false)
})
