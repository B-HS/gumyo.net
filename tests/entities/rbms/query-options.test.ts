import { afterAll, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { type QueryKey, type QueryObserverOptions } from '@tanstack/react-query'
import { aiCompareQueryOptions } from '@entities/rbms/ai-play/ai-play.query-options'
import { aiPracticeFolderQueryOptions, aiRecommendQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import { aiTrainingRemovalQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { aiModelsQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { chartLeaderboardQueryOptions, chartSearchQueryOptions } from '@entities/rbms/chart/chart.query-options'
import { courseCatalogEntryQueryOptions, courseRankingQueryOptions } from '@entities/rbms/course/course.query-options'
import {
    dashboardCalendarQueryOptions,
    dashboardOverviewQueryOptions,
    dashboardTableProgressQueryOptions,
} from '@entities/rbms/dashboard/dashboard.query-options'
import { foldersContainingQueryOptions, foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { playerRecentQueryOptions } from '@entities/rbms/player/player.query-options'
import { settingKeysQueryOptions } from '@entities/rbms/setting/setting.query-options'
import { tableSnapshotRecordsQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { tablesQueryOptions } from '@entities/rbms/table/table.query-options'
import type { HubRequest } from '@shared/api/client-fetch'
import { RBMS_QUERY_KEY, VIEWER_QUERY_KEYS } from '@shared/rbms/query/query-key'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const PAGINATION = { page: 2, limit: 20, total: 21, totalPages: 2 }
const RECORD = { clear: 'Hard', assist_grade: 0, ex_score: 1, minbp: 2, max_combo: 3, total_notes: 4, played_at: 5, scratch_auto: false }

const request = spyOn(globalThis, 'fetch')
spyOn(console, 'error').mockImplementation(() => undefined)

const respond = (response: Response) => request.mockImplementation(Object.assign(async () => response, { preconnect: () => undefined }))
const run = <Data, Key extends QueryKey>(options: QueryObserverOptions<Data, Error, Data, Data, Key>) =>
    createTestQueryClient().fetchQuery({ ...options, retry: false } as never) as Promise<Data>
const readUrls = () => request.mock.calls.map(([url]) => url)

beforeEach(() => {
    request.mockClear()
})

afterAll(() => {
    request.mockRestore()
})

describe('읽은 자료', () => {
    test('봉투를 벗긴다', async () => {
        respond(createDataResponse({ keys: [{ key: 'config', format: 'ron', updated_at: 10, size: 6 }] }))
        expect(await run(settingKeysQueryOptions())).toEqual([{ key: 'config', format: 'ron', updated_at: 10, size: 6 }])

        respond(createDataResponse({ table_id: 'insane1', records: { a: RECORD } }))
        expect(await run(tableSnapshotRecordsQueryOptions('insane1', 'user-1'))).toEqual({ a: RECORD } as never)
        expect(readUrls()).toEqual(['/api/fe/me/settings', '/api/fe/tables/insane1/records'])
    })

    test('게임도 읽는 주소에는 봉투가 없다', async () => {
        const table = { id: 'satellite', name: 'Satellite', url: null, folders: [], courses: [], extra: {} }
        respond(Response.json([table]))

        expect(await run(tablesQueryOptions())).toEqual([table])
        expect(readUrls()).toEqual(['/api/tables'])
    })

    test('차트의 답에는 그 곡을 실은 난이도표가 있다', async () => {
        const leaderboard = {
            chart: null,
            ranking: [],
            tables: [{ table_id: 'insane1', name: '표', symbol: '★', level: '12', level_index: 11 }],
        }
        respond(createDataResponse(leaderboard))

        expect(await run(chartLeaderboardQueryOptions('h', { include_scratch_auto: true }))).toEqual(leaderboard)
    })

    test('쪽 정보를 함께 준다', async () => {
        respond(Response.json({ success: true, data: [], pagination: PAGINATION }))

        expect(await run(playerRecentQueryOptions('al ice', { page: 2, limit: 20 }))).toEqual({ data: [], pagination: PAGINATION })
        expect(readUrls()).toEqual(['/api/fe/players/al%20ice/recent?page=2&limit=20'])
    })

    test('카탈로그에 없는 코스는 null 이고 다른 실패는 오류다', async () => {
        respond(createErrorResponse(404, 'IR_COURSE_NOT_FOUND', '없다'))
        expect(await run(courseCatalogEntryQueryOptions('ch 1'))).toBeNull()
        expect(readUrls()).toEqual(['/api/fe/courses/ch%201/catalog'])

        respond(createErrorResponse(500, 'INTERNAL_ERROR', '오류'))
        await expect(run(courseCatalogEntryQueryOptions('ch 1'))).rejects.toMatchObject({ code: 'INTERNAL_ERROR', status: 500 })
    })

    test('약속과 다른 답은 오류다', async () => {
        respond(createDataResponse([{ id: 'uf_1' }]))
        await expect(run(foldersQueryOptions())).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
    })
})

describe('부르는 주소', () => {
    const listPaths = async (...options: ((request: HubRequest) => { queryFn?: unknown })[]) => {
        const paths: string[] = []
        const record: HubRequest = async (path, _schema, query) => {
            paths.push(`${path} ${JSON.stringify(query ?? {})}`)
            throw new Error('여기까지만 본다')
        }
        await Promise.allSettled(options.map((create) => (create(record).queryFn as () => Promise<unknown>)()))
        return paths
    }

    test('조건은 쿼리로, id 는 인코딩해 경로로 보낸다', async () => {
        expect(
            await listPaths(
                (hub) => chartLeaderboardQueryOptions('a/b', { include_scratch_auto: false }, hub),
                (hub) => courseRankingQueryOptions('ch 1', { limit: 50, include_scratch_auto: true }, hub),
                (hub) => dashboardCalendarQueryOptions(182, hub),
                (hub) => dashboardTableProgressQueryOptions('stella st', hub),
                (hub) => foldersContainingQueryOptions('a'.repeat(32), hub),
                (hub) => aiModelsQueryOptions('ollama', hub),
                (hub) => aiRecommendQueryOptions('insane1', hub),
                (hub) => aiPracticeFolderQueryOptions({ source: 'weakness', focus_key: 'combo:trill+stair' }, hub),
                (hub) => aiCompareQueryOptions('sc_1', { against: 'rival', rival: 'bob' }, hub),
                (hub) => aiTrainingRemovalQueryOptions('tc_1', hub),
            ),
        ).toEqual([
            '/fe/charts/a%2Fb/leaderboard {"include_scratch_auto":false}',
            '/courses/ch%201/ranking {"limit":50,"include_scratch_auto":true}',
            '/fe/me/dashboard/calendar {"days":182}',
            '/fe/me/dashboard/tables/stella%20st/progress {}',
            `/fe/me/folders/containing/${'a'.repeat(32)} {}`,
            '/fe/me/ai/credentials/ollama/models {}',
            '/fe/me/ai/recommend {"table":"insane1"}',
            '/fe/me/ai/practice-folder {"source":"weakness","focus_key":"combo:trill+stair"}',
            '/fe/me/ai/plays/sc_1/compare {"against":"rival","rival":"bob"}',
            '/fe/me/ai/training-charts/tc_1/removal {}',
        ])
    })

    test('참과 거짓은 글자로 쓰고 빈 조건은 뺀다', async () => {
        respond(Response.json({ success: true, data: [], pagination: PAGINATION }))
        await run(chartSearchQueryOptions({ q: '', mode: undefined, level: 0, sort: 'level', page: 1, limit: 20 }))
        respond(createDataResponse({ chart: null, ranking: [], tables: [] }))
        await run(chartLeaderboardQueryOptions('h', { include_scratch_auto: false }))

        expect(readUrls()).toEqual([
            '/api/fe/charts/search?level=0&sort=level&page=1&limit=20',
            '/api/fe/charts/h/leaderboard?include_scratch_auto=false',
        ])
    })
})

describe('조회 키', () => {
    test('조건이 다르면 키가 다르다', () => {
        const keys = [
            chartLeaderboardQueryOptions('h', { include_scratch_auto: false }),
            chartLeaderboardQueryOptions('h', { include_scratch_auto: true }),
            dashboardOverviewQueryOptions(),
            dashboardCalendarQueryOptions(182),
            dashboardCalendarQueryOptions(30),
            aiRecommendQueryOptions('insane1'),
            aiRecommendQueryOptions('stella-st'),
        ].map(({ queryKey }) => JSON.stringify(queryKey))

        expect(new Set(keys).size).toBe(keys.length)
    })

    test('보는 사람의 자료만 지우는 목록에 있다', () => {
        const isForgotten = (queryKey: readonly unknown[]) =>
            VIEWER_QUERY_KEYS.some((prefix) => prefix.every((part, index) => queryKey[index] === part))

        expect(
            [
                RBMS_QUERY_KEY.FOLDER.CONTAINING('a'),
                RBMS_QUERY_KEY.TABLE_SNAPSHOT.RECORDS('insane1', 'user-1'),
                RBMS_QUERY_KEY.TOKEN.LIST,
                RBMS_QUERY_KEY.AI.MODELS('openai'),
                RBMS_QUERY_KEY.ADMIN.AI_LIMITS,
                RBMS_QUERY_KEY.DASHBOARD.OVERVIEW,
                RBMS_QUERY_KEY.SETTING.DETAIL('a', 'config'),
            ].every(isForgotten),
        ).toBe(true)
        expect(
            [
                RBMS_QUERY_KEY.STATS.SUMMARY,
                RBMS_QUERY_KEY.TABLE_SNAPSHOT.LIST,
                RBMS_QUERY_KEY.TABLE_SNAPSHOT.DETAIL('insane1'),
                RBMS_QUERY_KEY.COURSE.CATALOG,
            ].some(isForgotten),
        ).toBe(false)
    })
})
