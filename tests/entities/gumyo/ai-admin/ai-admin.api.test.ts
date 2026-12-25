import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { deleteAiConnection, switchAiConnection } from '@entities/gumyo/ai-admin/ai-admin.api'
import { aiConnectionListQueryOptions, aiPromptListQueryOptions, aiSessionListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import { aiConnectionListQuerySchema, aiPromptListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const OWNER = { userId: 'user-1', userEmail: 'user@example.com' }
const TIME = '2026-12-01T00:00:00.000Z'

const CONNECTION = {
    id: 7,
    ...OWNER,
    provider: 'codex',
    authType: 'oauth',
    status: 'reauth_required',
    statusDetail: 'expired',
    displayName: 'codex',
    lastUsedAt: null,
    lastRefreshedAt: TIME,
    modelsFetchedAt: TIME,
    createdAt: TIME,
    updatedAt: TIME,
} as const

const SESSION = {
    id: 'session-1',
    ...OWNER,
    provider: 'ollama',
    modelId: 'llama3',
    title: null,
    featureKey: null,
    messageCount: 2,
    lastMessageAt: null,
    createdAt: TIME,
}

const PROMPT = {
    id: 3,
    ...OWNER,
    name: '요약',
    description: null,
    stage: 'context',
    featureKey: 'calendar',
    sortOrder: 0,
    isActive: false,
    createdAt: TIME,
    updatedAt: TIME,
}

const ITEM_BY_LIST: Record<string, unknown> = { providers: CONNECTION, sessions: SESSION, prompts: PROMPT }

const createPageResponse = (item: unknown) =>
    Response.json({ success: true, data: [item], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })

afterEach(() => mock.restore())

test('세 목록은 조건을 hub 의 이름으로 보내고 쪽 목록을 받는다', async () => {
    const calls = stubHub(({ path }) => createPageResponse(ITEM_BY_LIST[new URL(path, 'http://hub').pathname.split('/').at(-1) ?? '']))
    const queryClient = new QueryClient()
    const connectionQuery = parseListQuery(aiConnectionListQuerySchema, 'status=reauth_required&provider=openai&page=2')
    const promptQuery = parseListQuery(aiPromptListQuerySchema, 'stage=context&isActive=false')

    const connections = await queryClient.fetchQuery(aiConnectionListQueryOptions(connectionQuery))
    const sessions = await queryClient.fetchQuery(aiSessionListQueryOptions({ featureKey: 'calendar' }))
    const prompts = await queryClient.fetchQuery(aiPromptListQueryOptions(promptQuery))

    expect(connections).toEqual({ data: [CONNECTION], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })
    expect([sessions.data, prompts.data]).toMatchObject([[SESSION], [PROMPT]])
    expect(calls.map(({ path }) => path)).toEqual([
        '/api/ai/admin/providers?status=reauth_required&page=2',
        '/api/ai/admin/sessions?featureKey=calendar',
        '/api/ai/admin/prompts?stage=context&isActive=false&page=1',
    ])
})

test('상태 변경과 삭제는 그 연결의 주소로 보낸다', async () => {
    const calls = stubHub(({ method }) => createDataResponse(method === 'PATCH' ? CONNECTION : { deleted: true }))

    await switchAiConnection(7, 'disabled')
    await deleteAiConnection(7)
    expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
        ['PATCH', '/api/ai/admin/providers/7', { status: 'disabled' }],
        ['DELETE', '/api/ai/admin/providers/7', undefined],
    ])
})

test('다시 로그인해야 하는 연결을 켜면 hub 의 코드를 던진다', async () => {
    stubHub(() => createErrorResponse(409, 'AI_PROVIDER_NEEDS_REAUTH', '켤 수 없습니다'))

    await expect(switchAiConnection(7, 'active')).rejects.toMatchObject({ code: 'AI_PROVIDER_NEEDS_REAUTH', status: 409 })
})
