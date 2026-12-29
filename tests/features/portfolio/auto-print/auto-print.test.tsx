import { afterEach, beforeEach, expect, jest, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import { AutoPrint } from '@features/portfolio/auto-print/auto-print.client'

const PRINT_DELAY_MS = 600
const IMAGE_WAIT_LIMIT_MS = 15_000
const MAX_LOADING_IMAGES = 8
const MICROTASK_TURNS = 20

const print = mock(() => {})

const flush = async (duration: number) => {
    jest.advanceTimersByTime(duration)
    for (let turn = 0; turn < MICROTASK_TURNS; turn += 1) await Promise.resolve()
}

const addImage = (decoded: Promise<void>) => {
    const image = document.createElement('img')
    image.decode = () => decoded
    document.body.append(image)
    return image
}

beforeEach(() => {
    jest.useFakeTimers()
    print.mockClear()
    window.print = print
})

afterEach(() => {
    jest.useRealTimers()
    document.querySelectorAll('img').forEach((image) => image.remove())
})

test('그림을 다 받은 뒤 인쇄 창을 한 번 연다', async () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    addImage(promise)
    render(<AutoPrint />)

    await flush(PRINT_DELAY_MS)
    expect(print).not.toHaveBeenCalled()

    resolve()
    await flush(0)
    expect(print).toHaveBeenCalledTimes(1)
})

test('그림을 한꺼번에 받지 않고 정한 수만큼 나눠 받는다', async () => {
    const downloads = Array.from({ length: MAX_LOADING_IMAGES + 2 }, () => Promise.withResolvers<void>())
    const images = downloads.map(({ promise }) => {
        const image = addImage(promise)
        image.loading = 'lazy'
        return image
    })
    const countLoading = () => images.filter(({ loading }) => loading === 'eager').length
    render(<AutoPrint />)

    await flush(PRINT_DELAY_MS)
    expect(countLoading()).toBe(MAX_LOADING_IMAGES)

    downloads[0]?.resolve()
    await flush(0)
    expect(countLoading()).toBe(MAX_LOADING_IMAGES + 1)
    expect(print).not.toHaveBeenCalled()

    downloads.forEach(({ resolve }) => resolve())
    await flush(0)
    expect(print).toHaveBeenCalledTimes(1)
})

test('받지 못한 그림이 있어도 연다', async () => {
    addImage(Promise.reject(new Error('broken')))
    render(<AutoPrint />)

    await flush(PRINT_DELAY_MS)
    expect(print).toHaveBeenCalledTimes(1)
})

test('그림이 끝없이 걸리면 기다리지 않고 연다', async () => {
    addImage(new Promise(() => {}))
    render(<AutoPrint />)

    await flush(PRINT_DELAY_MS)
    expect(print).not.toHaveBeenCalled()
    await flush(IMAGE_WAIT_LIMIT_MS)
    expect(print).toHaveBeenCalledTimes(1)
})

test('화면을 떠나면 열지 않는다', async () => {
    const { unmount } = render(<AutoPrint />)
    unmount()

    await flush(PRINT_DELAY_MS)
    expect(print).not.toHaveBeenCalled()
})
