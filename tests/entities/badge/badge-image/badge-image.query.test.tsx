import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { badgeImageOptions, downloadBadgeImage } from '@entities/badge/badge-image/badge-image.query'
import { getBadgeImagePath } from '@entities/badge/badge-image/badge-image-path'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

notifyManager.setScheduler(queueMicrotask)

const BADGE = createBadgeWithId('one', 'ts', 250)
const COMPLETE = 'public, max-age=31536000, immutable'
const STAND_IN = 'public, max-age=300'

const createImage = (cacheControl = COMPLETE) => new Response('image', { headers: { 'Cache-Control': cacheControl } })

const stubImage = (respond: (path: string, signal?: AbortSignal | null) => Response | Promise<Response>) => {
    const answer = async (input: RequestInfo | URL, init?: RequestInit) => respond(String(input), init?.signal)
    return spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: () => undefined }))
}

let queryClient: QueryClient

const renderImage = (path: string) =>
    renderHook((currentPath: string) => useQuery(badgeImageOptions(currentPath)), { initialProps: path, wrapper: createQueryWrapper(queryClient) })

beforeEach(() => {
    queryClient = new QueryClient()
})

afterEach(() => {
    queryClient.clear()
    mock.restore()
})

describe('badgeImageOptions', () => {
    test('늦게 온 옛 그림이 새 그림을 덮지 않고 앞 요청을 취소한다', async () => {
        const answers = new Map<string, (response: Response) => void>()
        const signals = new Map<string, AbortSignal | null | undefined>()
        stubImage((path, signal) => {
            signals.set(path, signal)
            return path === '/first' ? createImage() : new Promise((resolve) => answers.set(path, resolve))
        })
        const { result, rerender } = renderImage('/first')
        await waitFor(() => expect(result.current.data?.path).toBe('/first'))

        rerender('/old')
        await waitFor(() => expect(answers.has('/old')).toBe(true))
        rerender('/new')
        await waitFor(() => expect(answers.has('/new')).toBe(true))
        expect(result.current).toMatchObject({ data: { path: '/first' }, isPlaceholderData: true })
        expect(signals.get('/old')?.aborted).toBe(true)

        answers.get('/new')?.(createImage())
        await waitFor(() => expect(result.current).toMatchObject({ data: { path: '/new' }, isPlaceholderData: false }))
        await act(async () => answers.get('/old')?.(createImage()))
        expect(result.current.data?.path).toBe('/new')
    })

    test.each([
        [COMPLETE, true, 1],
        [STAND_IN, false, 2],
    ])('%s 의 그림을 다시 부르는 때', async (cacheControl, isComplete, requestCount) => {
        const fetchImage = stubImage(() => createImage(cacheControl))
        const load = () => queryClient.fetchQuery(badgeImageOptions('/image'))
        expect(await load()).toEqual({ path: '/image', isComplete })

        const updatedAt = Date.now()
        const now = spyOn(Date, 'now').mockReturnValue(updatedAt + 290_000)
        await load()
        expect(fetchImage).toHaveBeenCalledTimes(1)

        now.mockReturnValue(updatedAt + 300_001)
        await load()
        expect(fetchImage).toHaveBeenCalledTimes(requestCount)
    })

    test('그릴 수 없으면 이유를 알리고 다시 부르지 않는다', async () => {
        const details = [
            { field: 'width', message: 'Width is required' },
            { field: 'iconSize', message: 'Icon is too large' },
        ]
        const fetchImage = stubImage(() => Response.json({ error: 'Invalid parameter', details }, { status: 400 }))
        const { result } = renderImage('/image')
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(result.current.error).toMatchObject({ code: 'VALIDATION_ERROR', status: 400, message: 'Width is required. Icon is too large' })
        expect(fetchImage).toHaveBeenCalledTimes(1)
    })

    test.each([
        [429, { error: 'Too many requests' }, 'RATE_LIMITED'],
        [503, { error: 'Image generation failed', message: 'down' }, 'SERVICE_UNAVAILABLE'],
    ])('%d 응답을 구분한다', async (status, body, code) => {
        stubImage(() => Response.json(body, { status }))
        const { result } = renderImage('/image')
        await waitFor(() => expect(result.current.error).toMatchObject({ code, status }))
    })
})

describe('downloadBadgeImage', () => {
    test.each([
        ['svg', 'png-1'],
        ['png-3', 'png-3'],
    ] as const)('%s 를 고르면 %s 를 badge.png 로 저장한다', async (format, savedFormat) => {
        const fetchImage = stubImage(() => createImage())
        const names: string[] = []
        spyOn(URL, 'createObjectURL').mockReturnValue('blob:badge')
        spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            names.push(this.download)
        })
        await downloadBadgeImage(BADGE, format)

        expect(fetchImage.mock.lastCall?.[0]).toBe(getBadgeImagePath(BADGE, savedFormat))
        expect(names).toEqual(['badge.png'])
    })

    test('만들지 못한 그림은 저장하지 않는다', async () => {
        stubImage(() => Response.json({ error: 'Invalid parameter', details: [{ field: 'width', message: 'Too large' }] }, { status: 400 }))
        const click = spyOn(HTMLAnchorElement.prototype, 'click')

        await expect(downloadBadgeImage(BADGE, 'png-3')).rejects.toMatchObject({ message: 'Too large' })
        expect(click).not.toHaveBeenCalled()
    })
})
