import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/ai/prompts',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { aiPromptListQuerySchema, aiSessionListQuerySchema } = await import('@entities/gumyo/ai-admin/ai-admin.schema')
const { AiPromptList } = await import('@widgets/gumyo/ai-admin/ai-prompt-list.client')
const { AiSessionList } = await import('@widgets/gumyo/ai-admin/ai-session-list.client')

const TIME = '2026-12-25T01:00:00.000Z'
const OWNER = { userId: 'user-1', userEmail: 'member@example.com' }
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
const SESSION = {
    id: 'session-1',
    ...OWNER,
    provider: 'codex',
    modelId: 'model-1',
    title: null,
    featureKey: null,
    messageCount: 0,
    lastMessageAt: null,
    createdAt: TIME,
}
const VIEWER = { canListUsers: false, canOpenUsers: false }

const openHub = (item: unknown) =>
    stubHub(() => Response.json({ success: true, data: [item], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } }))

const createWrapper = () => createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))

afterEach(() => mock.restore())

test('프롬프트는 주소의 조건으로 읽고 켜진 조건을 모두 보인다', async () => {
    const calls = openHub(PROMPT)
    render(
        <TooltipProvider>
            <AiPromptList query={parseListQuery(aiPromptListQuerySchema, 'q=요약&stage=context&isActive=false&featureKey=calendar')} {...VIEWER} />
        </TooltipProvider>,
        { wrapper: createWrapper() },
    )

    await screen.findByTitle(PROMPT.name)
    expect(Object.fromEntries(new URLSearchParams(calls[0]?.path.split('?')[1]))).toEqual({
        q: '요약',
        stage: 'context',
        isActive: 'false',
        featureKey: 'calendar',
        page: '1',
    })
    expect(['검색어', '단계', '사용 여부', '기능'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)
    expect(screen.getByRole('table').textContent).toContain('사용 안 함')
})

test('제목이 없는 대화는 제목 없음으로 보인다', async () => {
    openHub(SESSION)
    render(
        <TooltipProvider>
            <AiSessionList query={parseListQuery(aiSessionListQuerySchema, '')} {...VIEWER} />
        </TooltipProvider>,
        { wrapper: createWrapper() },
    )

    expect(await screen.findByText('제목 없음')).toBeTruthy()
})
