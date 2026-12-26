import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { isValidElement, type ReactElement, type ReactNode, Suspense } from 'react'
import { QueryClient } from '@tanstack/react-query'
import * as nextServer from 'next/server'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createCourseMeta } from '@tests/support/rbms/create-course-catalog'
import { ApiError } from '@shared/api/api-error'

const request = mock<(path: string) => Promise<unknown>>()

mockNextIntl(ko)
mock.module('next/server', () => ({ ...nextServer, connection: async () => undefined }))
mock.module('@shared/rbms/api/rbms-server-request', () => ({ fetchRbmsCatalog: request, fetchRbmsRecords: request }))
mock.module('@shared/query/query-client', () => ({ getQueryClient: () => new QueryClient({ defaultOptions: { queries: { retry: false } } }) }))
mock.module('@widgets/rbms/player/player-detail', () => ({ PlayerDetail: () => null }))
mock.module('@widgets/rbms/course/course-detail', () => ({ CourseDetail: () => null }))

const playerPage = await import('@app/sites/rbms/[locale]/(shell)/players/[playerId]/page')
const coursePage = await import('@app/sites/rbms/[locale]/(shell)/courses/[courseHash]/page')

const PLAYER = { id: 'alice', name: '아무개', total_plays: 1, rank_points: 0, extra: {} }

const PAGES = [
    {
        name: '플레이어',
        mainPath: '/players/alice',
        main: PLAYER,
        title: PLAYER.name,
        fallbackTitle: ko.pages.route.player.title,
        open: () => playerPage.default({ params: Promise.resolve({ locale: 'ko', playerId: 'alice' }), searchParams: Promise.resolve({}) }),
        readMetadata: () => playerPage.generateMetadata({ params: Promise.resolve({ locale: 'ko', playerId: 'alice' }) }),
    },
    {
        name: '코스',
        mainPath: '/courses/hash-1',
        main: createCourseMeta(),
        title: createCourseMeta().name,
        fallbackTitle: ko.pages.route.courseDetail.title,
        open: () => coursePage.default({ params: Promise.resolve({ locale: 'ko', courseHash: 'hash-1' }), searchParams: Promise.resolve({}) }),
        readMetadata: () => coursePage.generateMetadata({ params: Promise.resolve({ locale: 'ko', courseHash: 'hash-1' }) }),
    },
]

const readFallback = (page: ReactNode) => {
    if (!isValidElement<{ fallback: ReactElement<{ title: string }> }>(page) || page.type !== Suspense) throw new Error('Suspense 가 아니다')
    return page.props.fallback.props
}

beforeEach(() => {
    request.mockReset()
})

describe.each(PAGES)('$name 화면', ({ mainPath, main, title, fallbackTitle, open, readMetadata }) => {
    const answerMain = (answer: () => Promise<unknown>) =>
        request.mockImplementation((path) => (path === mainPath ? answer() : new Promise(() => undefined)))

    test('구역의 조회가 끝나지 않아도 제목과 뼈대를 먼저 보인다', async () => {
        answerMain(async () => main)

        expect(readFallback(await open())).toMatchObject({ title })
        expect(request.mock.calls.length).toBeGreaterThan(1)
    })

    test('없는 자료는 구역을 기다리지 않고 404 다', async () => {
        answerMain(async () => Promise.reject(new ApiError('NOT_FOUND')))

        await expect(Promise.resolve(open())).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    })

    test('읽지 못하면 화면은 열고 색인은 막는다', async () => {
        answerMain(async () => Promise.reject(new ApiError('INTERNAL_ERROR')))

        expect(readFallback(await open())).toMatchObject({ title: fallbackTitle })
        expect(await readMetadata()).toMatchObject({ title: fallbackTitle, robots: { index: false, follow: false } })
    })

    test('읽은 자료는 색인을 막지 않는다', async () => {
        answerMain(async () => main)
        const metadata = await readMetadata()

        expect(metadata.title).toBe(title)
        expect('robots' in metadata).toBe(false)
    })
})
