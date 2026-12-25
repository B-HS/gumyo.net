import { beforeEach, expect, mock, test } from 'bun:test'

type CacheOptions = { revalidate: number; tags?: string[] }
type CacheEntry = { value: string; tags: string[] }

const entries = new Map<string, CacheEntry>()
const readOptions = mock((options: CacheOptions) => options)

const expireTag = (tag: string) => [...entries].filter(([, { tags }]) => tags.includes(tag)).forEach(([key]) => entries.delete(key))

mock.module('next/cache', () => ({
    unstable_cache: (load: () => Promise<unknown>, keyParts: string[], options: CacheOptions) => async () => {
        readOptions(options)
        const key = JSON.stringify(keyParts)
        const value = entries.get(key)?.value ?? JSON.stringify(await load())
        entries.set(key, { value, tags: options.tags ?? [] })
        const cached: unknown = JSON.parse(value)
        return cached
    },
}))

const { createCachedQuery } = await import('@shared/iidx-rank/server/create-cached-query')

beforeEach(() => {
    entries.clear()
    readOptions.mockClear()
})

const createRecords = () => {
    const load = mock(async (userId: string, revision: number) => `${userId}-${revision}`)
    return { load, read: createCachedQuery('checker', load, { revalidate: 60, tags: (userId) => [`user:${userId}:records`] }) }
}

test('같은 인자는 한 번만 읽는다', async () => {
    const { load, read } = createRecords()

    expect([await read('a', 1), await read('a', 1)]).toEqual(['a-1', 'a-1'])
    expect(load).toHaveBeenCalledTimes(1)
    expect(readOptions).toHaveBeenCalledWith({ revalidate: 60, tags: ['user:a:records'] })
})

test('번호가 오르면 새 값을 읽고 사용자의 값이 섞이지 않는다', async () => {
    const { read } = createRecords()

    expect([await read('a', 1), await read('a', 2), await read('b', 1)]).toEqual(['a-1', 'a-2', 'b-1'])
})

test('load 가 쓰지 않는 인자도 키에 들어간다', async () => {
    const load = mock(async () => 'catalog')
    const read = createCachedQuery<[number], string>('catalog', load, { revalidate: 300 })
    await read(1)
    await read(2)

    expect(load).toHaveBeenCalledTimes(2)
})

test('이름이 다르면 인자가 같아도 섞이지 않고 키가 사이트 이름으로 시작한다', async () => {
    const readUsers = createCachedQuery('user-list', async (page: number) => `users-${page}`, { revalidate: 60 })
    const readPosts = createCachedQuery('post-list', async (page: number) => `posts-${page}`, { revalidate: 60 })

    expect([await readUsers(1), await readPosts(1)]).toEqual(['users-1', 'posts-1'])
    expect([...entries.keys()]).toEqual(['["iidx-rank","user-list","1"]', '["iidx-rank","post-list","1"]'])
})

test('태그를 만료하면 그 사용자의 값만 다시 읽는다', async () => {
    const { load, read } = createRecords()
    await read('a', 1)
    await read('b', 1)
    expireTag('user:a:records')
    await read('a', 1)
    await read('b', 1)

    expect(load.mock.calls).toEqual([
        ['a', 1],
        ['b', 1],
        ['a', 1],
    ])
})
