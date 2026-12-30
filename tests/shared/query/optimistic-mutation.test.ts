import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { MutationObserver, onlineManager, type QueryClient, QueryObserver } from '@tanstack/react-query'
import { optimisticMutationOptions, snapshotQueries } from '@shared/query/optimistic-mutation'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'

type LikeState = { count: number; liked: boolean }

const LIKE_KEY = ['like', 1] as const
const LIKED_STATE: LikeState = { count: 1, liked: true }

let queryClient: QueryClient

beforeEach(() => {
    queryClient = createTestQueryClient()
})

afterEach(() => onlineManager.setOnline(true))

const updateLike = (previous: LikeState, liked: boolean): LikeState =>
    previous.liked === liked ? previous : { count: Math.max(previous.count + (liked ? 1 : -1), 0), liked }

const createLikeMutation = (mutationFn: (liked: boolean) => Promise<unknown>, onError?: (error: Error) => void) =>
    new MutationObserver(
        queryClient,
        optimisticMutationOptions<LikeState, boolean>({ queryClient, queryKey: LIKE_KEY, mutationFn, update: updateLike, onError }),
    )

describe('snapshotQueries', () => {
    test('앞부분 키로 여러 조회를 보관하고 되돌린다', async () => {
        const december = ['calendar', 'events', '2026-12-01', '2026-12-31']
        const january = ['calendar', 'events', '2027-01-01', '2027-01-31']
        const groups = ['calendar', 'groups']
        queryClient.setQueryData(december, ['a', 'b'])
        queryClient.setQueryData(january, ['b'])
        queryClient.setQueryData(groups, ['work'])

        const restore = await snapshotQueries(queryClient, [['calendar', 'events']])
        queryClient.setQueriesData<string[]>({ queryKey: ['calendar'] }, (previous) => previous?.filter((id) => id !== 'b' && id !== 'work'))
        expect([december, january, groups].map((queryKey) => queryClient.getQueryData<string[]>(queryKey))).toEqual([['a'], [], []])

        restore()
        expect([december, january, groups].map((queryKey) => queryClient.getQueryData<string[]>(queryKey))).toEqual([['a', 'b'], ['b'], []])
    })

    test('서로 다른 키를 함께 보관한다', async () => {
        queryClient.setQueryData(['trip', 'list'], [{ id: 1, isFavorite: false }])
        queryClient.setQueryData(['trip', 'favorites'], [])

        const restore = await snapshotQueries(queryClient, [
            ['trip', 'list'],
            ['trip', 'favorites'],
        ])
        queryClient.setQueryData(['trip', 'list'], [{ id: 1, isFavorite: true }])
        queryClient.setQueryData(['trip', 'favorites'], [{ id: 1, isFavorite: true }])
        restore()

        expect(queryClient.getQueryData<unknown>(['trip', 'list'])).toEqual([{ id: 1, isFavorite: false }])
        expect(queryClient.getQueryData<unknown>(['trip', 'favorites'])).toEqual([])
    })

    test('먼저 출발한 조회가 나중에 끝나도 새 값을 덮지 않는다', async () => {
        const response = Promise.withResolvers<string>()
        queryClient.setQueryData(['views'], 'previous')
        const running = queryClient.fetchQuery({ queryKey: ['views'], queryFn: () => response.promise }).catch(() => null)

        await snapshotQueries(queryClient, [['views']])
        queryClient.setQueryData(['views'], 'optimistic')
        response.resolve('stale')
        await running

        expect(queryClient.getQueryData<string>(['views'])).toBe('optimistic')
    })
})

describe('optimisticMutationOptions', () => {
    test('응답을 기다리지 않고 바꾸고, 끝나면 다시 받는다', async () => {
        const response = Promise.withResolvers<void>()
        const queryFn = mock(async (): Promise<LikeState> => ({ count: 11, liked: true }))
        queryClient.setQueryData<LikeState>(LIKE_KEY, { count: 5, liked: false })
        const unsubscribe = new QueryObserver(queryClient, { queryKey: LIKE_KEY, queryFn, staleTime: Infinity }).subscribe(() => {})

        const request = createLikeMutation(() => response.promise).mutate(true)
        await Bun.sleep(0)
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual({ count: 6, liked: true })
        expect(queryFn).not.toHaveBeenCalled()

        response.resolve()
        await request
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual({ count: 11, liked: true })
        unsubscribe()
    })

    test('실패하면 이전 값으로 되돌리고 알린 뒤 다시 받는다', async () => {
        const error = new Error('failed')
        const onError = mock()
        queryClient.setQueryData<LikeState>(LIKE_KEY, LIKED_STATE)

        await expect(createLikeMutation(() => Promise.reject(error), onError).mutate(false)).rejects.toBe(error)
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual(LIKED_STATE)
        expect(queryClient.getQueryState(LIKE_KEY)?.isInvalidated).toBe(true)
        expect(onError.mock.calls).toEqual([[error]])
    })

    test('관계없는 조회는 끊지도 다시 받지도 않는다', async () => {
        const response = Promise.withResolvers<string>()
        queryClient.setQueryData<LikeState>(LIKE_KEY, LIKED_STATE)
        queryClient.setQueryData(['posts', 'stored'], 'stored')
        const running = queryClient.fetchQuery({ queryKey: ['posts', 'running'], queryFn: () => response.promise })

        await createLikeMutation(async () => null).mutate(false)
        response.resolve('loaded')

        expect(await running).toBe('loaded')
        expect(queryClient.getQueryState(['posts', 'stored'])?.isInvalidated).toBe(false)
    })

    test('오프라인이면 미리 고친 값을 남겨 두지 않고 바로 되돌린다', async () => {
        onlineManager.setOnline(false)
        queryClient.setQueryData<LikeState>(LIKE_KEY, LIKED_STATE)

        await expect(createLikeMutation(() => Promise.reject(new Error('NETWORK'))).mutate(false)).rejects.toThrow('NETWORK')
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual(LIKED_STATE)
    })

    test('같은 상태로 다시 눌러도 수가 바뀌지 않고 0 아래로 내려가지 않는다', async () => {
        queryClient.setQueryData<LikeState>(LIKE_KEY, LIKED_STATE)
        await createLikeMutation(async () => null).mutate(true)
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual(LIKED_STATE)

        queryClient.setQueryData<LikeState>(LIKE_KEY, { count: 0, liked: true })
        await createLikeMutation(async () => null).mutate(false)
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual({ count: 0, liked: false })
    })

    test('받아 둔 값이 없으면 미리 고치지 않고, 취소한 첫 조회를 끝난 뒤 다시 받는다', async () => {
        const saved: LikeState[] = [{ count: 0, liked: false }]
        const queryFn = mock(async () => {
            await Bun.sleep(20)
            return saved.at(-1) ?? null
        })
        const unsubscribe = new QueryObserver(queryClient, { queryKey: LIKE_KEY, queryFn }).subscribe(() => {})

        const request = createLikeMutation(async () => saved.push(LIKED_STATE)).mutate(true)
        await Bun.sleep(0)
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toBeUndefined()

        await request
        expect(queryClient.getQueryData<LikeState>(LIKE_KEY)).toEqual(LIKED_STATE)
        expect(queryFn).toHaveBeenCalledTimes(2)
        unsubscribe()
    })
})

describe('로그아웃한 뒤에 실패한 변경', () => {
    const NOTE_KEY = ['user-state', 'trip-1']

    const startChangeAndSignOut = async () => {
        const response = Promise.withResolvers<void>()
        const options = optimisticMutationOptions<string, string>({
            queryClient,
            queryKey: NOTE_KEY,
            mutationFn: () => response.promise,
            update: (_previous, note) => note,
        })
        queryClient.setQueryData(NOTE_KEY, '이전 사용자의 메모')
        const change = new MutationObserver(queryClient, options).mutate('고친 메모').catch(() => null)
        await Bun.sleep(0)
        expect(queryClient.getQueryData<string>(NOTE_KEY)).toBe('고친 메모')
        queryClient.removeQueries({ queryKey: ['user-state'] })

        return async () => {
            response.reject(new Error('UNAUTHORIZED'))
            await change
        }
    }

    test('지운 조회를 다시 만들지 않는다', async () => {
        const fail = await startChangeAndSignOut()
        await fail()

        expect(queryClient.getQueryState(NOTE_KEY)).toBeUndefined()
    })

    test('다음 사용자가 같은 키로 받은 값을 덮지 않는다', async () => {
        const fail = await startChangeAndSignOut()
        await queryClient.fetchQuery({ queryKey: NOTE_KEY, queryFn: async () => '다음 사용자의 메모' })
        await fail()

        expect(queryClient.getQueryData<string>(NOTE_KEY)).toBe('다음 사용자의 메모')
    })
})

describe('겹친 변경', () => {
    const IDS_KEY = ['ids', 'article'] as const

    const startOverlap = (respond: (id: number) => Promise<unknown>) => {
        const saved: number[] = []
        const shown: (number[] | undefined)[] = []
        const queryFn = mock(async () => [...saved])
        queryClient.setQueryData<number[]>(IDS_KEY, [])
        const unsubscribe = new QueryObserver(queryClient, { queryKey: IDS_KEY, queryFn, staleTime: Infinity }).subscribe(({ data }) => {
            if (data !== shown.at(-1)) shown.push(data)
        })
        const options = optimisticMutationOptions<number[], number>({
            queryClient,
            queryKey: IDS_KEY,
            mutationFn: async (id) => {
                await respond(id)
                saved.push(id)
            },
            update: (previous, id) => [...previous, id],
        })
        const add = (id: number) => new MutationObserver(queryClient, options).mutate(id)

        return { add, shown, queryFn, unsubscribe }
    }

    test('먼저 끝난 요청이 아직 저장되지 않은 변경을 지우지 않는다', async () => {
        const responses = new Map([1, 2].map((id) => [id, Promise.withResolvers<void>()]))
        const { add, shown, queryFn, unsubscribe } = startOverlap(async (id) => responses.get(id)?.promise)

        const first = add(1)
        await Bun.sleep(0)
        const second = add(2)
        await Bun.sleep(0)
        responses.get(1)?.resolve()
        await first
        await Bun.sleep(0)
        expect(queryFn).not.toHaveBeenCalled()

        responses.get(2)?.resolve()
        await second
        expect(queryFn).toHaveBeenCalledTimes(1)
        expect(shown).toEqual([[1], [1, 2]])
        unsubscribe()
    })

    test('앞 요청이 실패해도 모두 끝나면 서버의 값이 남는다', async () => {
        const responses = new Map([1, 2].map((id) => [id, Promise.withResolvers<void>()]))
        const { add, queryFn, unsubscribe } = startOverlap(async (id) => responses.get(id)?.promise)

        const first = add(1).catch(() => null)
        await Bun.sleep(0)
        const second = add(2)
        await Bun.sleep(0)
        responses.get(1)?.reject(new Error('failed'))
        await first
        responses.get(2)?.resolve()
        await second

        expect(queryFn).toHaveBeenCalledTimes(1)
        expect(queryClient.getQueryData<number[]>(IDS_KEY)).toEqual([2])
        unsubscribe()
    })

    test('동시에 끝나도 한 번은 다시 받는다', async () => {
        const response = Promise.withResolvers<void>()
        const { add, queryFn, unsubscribe } = startOverlap(() => response.promise)

        const requests = Promise.all([add(1), add(2)])
        await Bun.sleep(0)
        response.resolve()
        await requests

        expect(queryFn).toHaveBeenCalledTimes(1)
        expect(queryClient.getQueryData<number[]>(IDS_KEY)).toEqual([1, 2])
        unsubscribe()
    })

    test('다른 키의 변경은 기다리지 않는다', async () => {
        const { add, queryFn, unsubscribe } = startOverlap(async () => null)
        const pending = Promise.withResolvers<void>()
        const other = createLikeMutation(() => pending.promise).mutate(true)

        await add(1)
        expect(queryFn).toHaveBeenCalledTimes(1)

        pending.resolve()
        await other
        unsubscribe()
    })
})
