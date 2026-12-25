import { describe, expect, test } from 'bun:test'
import { type QueryKey, QueryClient } from '@tanstack/react-query'
import { QUERY_KEY } from '@shared/query/query-key'

const USER_ID = 'user-1'

const isPrefixOf = (prefix: QueryKey, queryKey: QueryKey) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(queryKey, true)
    return queryClient.getQueriesData({ queryKey: prefix }).length === 1
}

describe('원본과 같은 값', () => {
    test('세션은 모든 사이트가 하나를 쓴다', () => {
        expect(QUERY_KEY.AUTH.SESSION).toEqual(['auth', 'session'])
    })

    test('blog, AI, 일정, 이력서', () => {
        expect(QUERY_KEY.VIEWER.ADMIN_POST_COUNTS).toEqual(['viewer', 'admin-post-counts'])
        expect(QUERY_KEY.VIEWER.IMAGES).toEqual(['viewer', 'images'])
        expect(QUERY_KEY.VIEWER.COMMENTS(3)).toEqual(['viewer', 'comments', 3])
        expect(QUERY_KEY.AI.PROVIDERS).toEqual(['ai', 'providers'])
        expect(QUERY_KEY.AI.MODELS('ollama')).toEqual(['ai', 'models', 'ollama'])
        expect(QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE('2026-12-01', '2026-12-31')).toEqual(['calendar', 'events', '2026-12-01', '2026-12-31'])
        expect(QUERY_KEY.HUB_CALENDAR.GROUPS).toEqual(['calendar', 'groups'])
        expect(QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION).toEqual(['calendar', 'subscription'])
        expect(QUERY_KEY.WEB_RESUME.DETAIL).toEqual(['web-resume', 'detail'])
    })

    test('보관함', () => {
        const query = { folderId: 'root', page: 2 }

        expect(QUERY_KEY.DRIVE.USER(USER_ID)).toEqual(['drive', USER_ID])
        expect(QUERY_KEY.DRIVE.FOLDERS(USER_ID)).toEqual(['drive', USER_ID, 'folders'])
        expect(QUERY_KEY.DRIVE.FOLDER_LIST(USER_ID, 'parent-1')).toEqual(['drive', USER_ID, 'folders', 'list', 'parent-1'])
        expect(QUERY_KEY.DRIVE.FOLDER_LIST(USER_ID)).toEqual(['drive', USER_ID, 'folders', 'list', 'root'])
        expect(QUERY_KEY.DRIVE.FOLDER_TREE(USER_ID)).toEqual(['drive', USER_ID, 'folders', 'tree'])
        expect(QUERY_KEY.DRIVE.FOLDER_DETAIL(USER_ID, 'folder-1')).toEqual(['drive', USER_ID, 'folders', 'detail', 'folder-1'])
        expect(QUERY_KEY.DRIVE.ASSETS(USER_ID)).toEqual(['drive', USER_ID, 'assets'])
        expect(QUERY_KEY.DRIVE.ASSET_LIST(USER_ID, query)).toEqual(['drive', USER_ID, 'assets', 'list', query])
        expect(QUERY_KEY.DRIVE.ASSET_DETAIL(USER_ID, 42)).toEqual(['drive', USER_ID, 'assets', 'detail', 42])
        expect(QUERY_KEY.DRIVE.QUOTA(USER_ID)).toEqual(['drive', USER_ID, 'quota'])
    })
})

test('로그 목록은 사용자마다 다른 키를 쓴다', () => {
    expect(QUERY_KEY.BLOG_MESSAGE.PAGE(USER_ID, 2)).toEqual(['message', 'page', USER_ID, 2])
})

test('모든 글쓴이의 로그는 이어 읽는 위치마다 다른 키를 쓴다', () => {
    expect(QUERY_KEY.BLOG_MESSAGE.TIMELINE({ cursor: 'next', limit: 10 })).toEqual(['message', 'timeline', { cursor: 'next', limit: 10 }])
})

describe('앞부분으로 한 번에 다루기', () => {
    test.each<[string, QueryKey, readonly QueryKey[]]>([
        ['관리자용 조회', QUERY_KEY.VIEWER.ALL, [QUERY_KEY.VIEWER.ADMIN_POST_COUNTS, QUERY_KEY.VIEWER.IMAGES, QUERY_KEY.VIEWER.COMMENTS(3)]],
        [
            '보는 사람의 일본식 이력서',
            QUERY_KEY.VIEWER.ALL,
            [QUERY_KEY.JAPANESE_RESUME.LIST, QUERY_KEY.JAPANESE_RESUME.CONTENTS, QUERY_KEY.JAPANESE_RESUME.DETAIL(7)],
        ],
        ['AI', QUERY_KEY.AI.ALL, [QUERY_KEY.AI.PROVIDERS, QUERY_KEY.AI.MODELS('ollama')]],
        [
            '일정 전체',
            QUERY_KEY.HUB_CALENDAR.ALL,
            [
                QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE('2026-12-01', '2026-12-31'),
                QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.LIST({ page: 1 }),
                QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.DETAIL('event-1'),
                QUERY_KEY.HUB_CALENDAR.GROUPS,
                QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
            ],
        ],
        [
            '한 사용자의 보관함',
            QUERY_KEY.DRIVE.USER(USER_ID),
            [
                QUERY_KEY.DRIVE.FOLDER_LIST(USER_ID),
                QUERY_KEY.DRIVE.FOLDER_TREE(USER_ID),
                QUERY_KEY.DRIVE.FOLDER_DETAIL(USER_ID, 'folder-1'),
                QUERY_KEY.DRIVE.ASSET_LIST(USER_ID, {}),
                QUERY_KEY.DRIVE.ASSET_DETAIL(USER_ID, 42),
                QUERY_KEY.DRIVE.QUOTA(USER_ID),
            ],
        ],
    ])('%s', (_name, prefix, queryKeys) => {
        expect(queryKeys.filter((queryKey) => !isPrefixOf(prefix, queryKey))).toEqual([])
    })

    test('메일은 목록, 검색, 상세, 대화를 따로 다루고 걸러 보는 값 하나로도 목록을 찾는다', () => {
        const { ALL, LISTS, LIST, SEARCHES, SEARCH, DETAILS, DETAIL, BODY, THREADS, THREAD, SENDERS, SENDER_DOMAIN } = QUERY_KEY.MAILBOX.MESSAGES
        const unreadList = LIST({ accountId: 1, folderId: 2, isRead: false })
        const queryKeys = [unreadList, SEARCH({ q: 'report' }), DETAIL(3), BODY(3), THREAD(1, 'thread-1'), SENDERS, SENDER_DOMAIN({ limit: 20 })]

        expect(queryKeys.filter((queryKey) => !isPrefixOf(ALL, queryKey))).toEqual([])
        expect([LISTS, SEARCHES, DETAILS, THREADS].map((prefix) => queryKeys.filter((queryKey) => isPrefixOf(prefix, queryKey)))).toEqual([
            [unreadList],
            [SEARCH({ q: 'report' })],
            [DETAIL(3)],
            [THREAD(1, 'thread-1')],
        ])
        expect(isPrefixOf(LIST({ isRead: false }), unreadList)).toBe(true)
        expect(isPrefixOf(LIST({ isRead: true }), unreadList)).toBe(false)
    })

    test('메일을 새로 읽을 때 계정, 폴더, 동기화 상태는 걸리지 않는다', () => {
        const { ACCOUNTS, FOLDERS, MESSAGES, SYNC_STATUS } = QUERY_KEY.MAILBOX

        expect([ACCOUNTS, FOLDERS.LIST(1), SYNC_STATUS(1)].filter((queryKey) => isPrefixOf(MESSAGES.ALL, queryKey))).toEqual([])
        expect(isPrefixOf(FOLDERS.ALL, FOLDERS.LIST(1))).toBe(true)
        expect(isPrefixOf(['mailbox'], SYNC_STATUS(1))).toBe(true)
    })

    test('로그아웃은 모든 사용자의 보관함을 지우고, 사용자 키는 다른 사용자를 건드리지 않는다', () => {
        expect(isPrefixOf(QUERY_KEY.DRIVE.ALL, QUERY_KEY.DRIVE.QUOTA('user-2'))).toBe(true)
        expect(isPrefixOf(QUERY_KEY.DRIVE.USER(USER_ID), QUERY_KEY.DRIVE.QUOTA('user-2'))).toBe(false)
    })

    test('기간별 일정을 미리 고칠 때 모양이 다른 원본 일정은 걸리지 않는다', () => {
        expect(isPrefixOf(QUERY_KEY.HUB_CALENDAR.EVENTS.ALL, QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE('2026-12-01', '2026-12-31'))).toBe(true)
        expect(isPrefixOf(QUERY_KEY.HUB_CALENDAR.EVENTS.ALL, QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.LIST({ page: 1 }))).toBe(false)
        expect(isPrefixOf(QUERY_KEY.HUB_CALENDAR.EVENTS.ALL, QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.DETAIL('event-1'))).toBe(false)
    })
})
