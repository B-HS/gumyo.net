import { expect, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import type { HubRequest } from '@shared/api/client-fetch'

test('서버가 넘긴 요청 함수로 두 조회를 읽는다', async () => {
    const paths: string[] = []
    const request: HubRequest = async (path, schema) => {
        paths.push(path)
        return schema.parse({ success: true, data: [] })
    }
    const queryClient = new QueryClient()

    expect(await queryClient.fetchQuery(aiProvidersQueryOptions(request))).toEqual([])
    expect(await queryClient.fetchQuery(aiModelsQueryOptions('ollama', request))).toEqual([])
    expect(paths).toEqual(['/api/ai/providers', '/api/ai/ollama/models'])
})
