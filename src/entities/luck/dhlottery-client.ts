import 'server-only'
import { z } from 'zod'
import { dhlotteryEpisodeSchema, dhlotteryListSchema, dhlotteryResultSchema } from '@entities/luck/dhlottery.schema'

type FetchResponse = (url: string, init: RequestInit) => Promise<Response>

const RESULT_URL = 'https://www.dhlottery.co.kr/lt645/selectPstLt645InfoNew.do'
const REQUEST_TIMEOUT_MS = 10_000
const MAX_RESPONSE_LENGTH = 512 * 1024

const parseResponse = <Schema extends z.ZodType>(schema: Schema, value: unknown) => {
    const parsed = schema.safeParse(value)
    if (!parsed.success) throw new Error(`응답 검사 실패: ${z.prettifyError(parsed.error)}`)
    return parsed.data
}

export const createDhlotteryClient = (fetchResponse: FetchResponse) => ({
    fetchResult: async (episode: number) => {
        const response = await fetchResponse(`${RESULT_URL}?${new URLSearchParams({ srchLtEpsd: String(episode) })}`, {
            headers: { 'Accept': 'application/json', 'User-Agent': 'lotto-checker/1.0' },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        })
        if (!response.ok) throw new Error(`응답 상태 ${response.status}`)

        const text = await response.text()
        if (text.length > MAX_RESPONSE_LENGTH) throw new Error(`응답이 너무 크다: ${text.length}자`)

        const body: unknown = JSON.parse(text)
        const item = parseResponse(dhlotteryListSchema, body).find(
            (candidate) => dhlotteryEpisodeSchema.safeParse(candidate).data?.ltEpsd === episode,
        )
        return item === undefined ? null : parseResponse(dhlotteryResultSchema, item)
    },
})

export type DhlotteryClient = ReturnType<typeof createDhlotteryClient>
