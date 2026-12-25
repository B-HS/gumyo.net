import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { use } from 'react'
import { LogFeedContext, type LogFeedValue } from '@features/blog/log/log-feed-context.client'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { TIMESTAMP } from '@tests/support/fake-hub'

mock.module('@shared/blog/lib/images/profile.jpeg', () => ({ default: { src: '/profile.jpeg', width: 100, height: 100 } }))
mock.module('@shared/blog/lib/images/seyanaprofile.png', () => ({ default: { src: '/log.png', width: 100, height: 100 } }))

const { LogFeedProvider } = await import('@widgets/blog/log/log-feed-provider.client')

const OWNER = { id: OWNER_USER_ID, name: '주인', image: null }
const createMessage = (id: string, user = OWNER) => ({
    id,
    userId: user.id,
    body: `본문 ${id}`,
    replyToId: null,
    retweetOfId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
    images: [],
    user,
})

const requestedCursors: (string | null)[] = []
const respond = mock<() => Response>()
spyOn(globalThis, 'fetch').mockImplementation(
    Object.assign(
        async (input: string | URL | Request) => {
            requestedCursors.push(new URL(String(input), 'http://localhost').searchParams.get('cursor'))
            return respond()
        },
        { preconnect: () => undefined },
    ),
)

const createTimeline = (ids: string[], nextCursor: string | null) =>
    Response.json({ success: true, data: { content: ids.map((id) => createMessage(id)), nextCursor, totalElements: 9 } })

const feed: { value: LogFeedValue | null } = { value: null }
const Probe = () => {
    const value = use(LogFeedContext)
    return (
        <button
            type='button'
            ref={() => {
                feed.value = value
            }}
            onClick={() => void value.loadMore()}>
            {value.appendedEntries.map(({ id }) => id).join(',')}|{value.status}|{String(value.hasMore)}
        </button>
    )
}

const getText = () => screen.getByRole('button').textContent
const loadMore = () => act(async () => feed.value?.loadMore())

const renderFeed = (ids = ['a', 'b'], cursor: string | null = 'after-b') => {
    const createElement = (entryIds: string[], nextCursor: string | null) => (
        <LogFeedProvider serverEntryIds={entryIds} serverOldestCreatedAt={TIMESTAMP} serverNextCursor={nextCursor} total={9}>
            <Probe />
        </LogFeedProvider>
    )
    const { rerender } = render(createElement(ids, cursor), { wrapper: createQueryWrapper(new QueryClient()) })
    return (nextIds: string[], nextCursor: string | null) => rerender(createElement(nextIds, nextCursor))
}

beforeEach(() => {
    requestedCursors.length = 0
    respond.mockReset()
})

test('커서로 이어 읽고 커서가 없을 때만 끝난다', async () => {
    renderFeed()
    respond.mockImplementationOnce(() => createTimeline(['a', 'b'], 'after-x'))
    await loadMore()
    expect(getText()).toBe('|idle|true')

    respond.mockImplementationOnce(() => createTimeline(['c'], null))
    await loadMore()
    expect(getText()).toBe('c|idle|false')
    expect(requestedCursors).toEqual(['after-b', 'after-x'])
})

test('실패하면 읽은 로그를 남기고 같은 자리에서 다시 읽는다', async () => {
    renderFeed()
    respond.mockImplementationOnce(() => createTimeline(['c'], 'after-c'))
    await loadMore()
    respond.mockImplementationOnce(() => new Response(null, { status: 500 }))
    await loadMore()
    expect(getText()).toBe('c|error|true')

    respond.mockImplementationOnce(() => createTimeline(['d'], null))
    await loadMore()
    expect(getText()).toBe('c,d|idle|false')
    expect(requestedCursors).toEqual(['after-b', 'after-c', 'after-c'])
})

test('지워서 앞 목록이 당겨지면 겹치지 않고, 새 로그에 밀려 사이가 비면 다시 읽는다', async () => {
    const update = renderFeed()
    respond.mockImplementationOnce(() => createTimeline(['c', 'd'], null))
    await loadMore()

    update(['a', 'c'], 'after-c')
    expect(getText()).toBe('d|idle|false')

    update(['new', 'a'], 'after-a')
    expect(getText()).toBe('|idle|true')
})

test('읽는 동안 지운 로그가 되살아나지 않는다', async () => {
    renderFeed()
    respond.mockImplementationOnce(() => createTimeline(['c', 'd'], 'after-d'))
    await loadMore()

    const { promise, resolve } = Promise.withResolvers<void>()
    const fetchNext = spyOn(globalThis, 'fetch')
    fetchNext.mockImplementationOnce(
        Object.assign(
            async () => {
                await promise
                return createTimeline(['e'], null)
            },
            { preconnect: () => undefined },
        ),
    )
    await act(async () => void feed.value?.loadMore())
    await act(async () => feed.value?.removeEntry('c'))
    await act(async () => resolve())

    await waitFor(() => expect(getText()).toBe('d,e|idle|false'))
})
