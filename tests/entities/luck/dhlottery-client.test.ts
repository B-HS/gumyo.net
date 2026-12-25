import { describe, expect, mock, test } from 'bun:test'
import { createDhlotteryClient } from '@entities/luck/dhlottery-client'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const EXPECTED_RESULT = createLottoResult()

const ITEM = {
    ltEpsd: 1210,
    ltRflYmd: '20260207',
    tm1WnNo: 1,
    tm2WnNo: 7,
    tm3WnNo: 9,
    tm4WnNo: 17,
    tm5WnNo: 27,
    tm6WnNo: 38,
    bnsWnNo: 31,
    rnk1WnNope: 24,
    rnk1WnAmt: 1_102_298_407,
    rnk1SumWnAmt: 26_455_161_768,
    rnk2WnNope: 153,
    rnk2WnAmt: 28_818_259,
    rnk2SumWnAmt: 4_409_193_627,
    rnk3WnNope: 4649,
    rnk3WnAmt: 948_418,
    rnk3SumWnAmt: 4_409_195_282,
    rnk4WnNope: 211_663,
    rnk4WnAmt: 50_000,
    rnk4SumWnAmt: 10_583_150_000,
    rnk5WnNope: 3_139_766,
    rnk5WnAmt: 5000,
    rnk5SumWnAmt: 15_698_830_000,
    wholEpsdSumNtslAmt: 123_111_058_000,
    rlvtEpsdSumNtslAmt: 123_111_058_000,
    winType0: 0,
    winType1: 20,
    winType2: 2,
    winType3: 2,
    sumWnNope: 3_356_255,
    gmSqNo: 1,
}

const fetchFrom = (body: unknown, init?: ResponseInit) => {
    const respond = mock<Parameters<typeof createDhlotteryClient>[0]>(async () => Response.json(body, init))
    return { respond, result: createDhlotteryClient(respond).fetchResult(1210) }
}

const fetchItem = (overrides: Record<string, unknown>) => fetchFrom({ data: { list: [{ ...ITEM, ...overrides }] } }).result

test('요청한 회차를 물어 저장할 모양으로 바꾼다', async () => {
    const { respond, result } = fetchFrom({ data: { list: [{ ...ITEM, ltEpsd: 1209 }, ITEM] } })

    expect({ id: 1, ...(await result) }).toEqual(EXPECTED_RESULT)
    expect(respond.mock.calls[0]?.[0]).toBe('https://www.dhlottery.co.kr/lt645/selectPstLt645InfoNew.do?srchLtEpsd=1210')
})

test.each([
    ['다른 회차만 있을 때', { data: { list: [{ ...ITEM, ltEpsd: 1209 }] } }],
    ['목록이 비었을 때', { data: { list: [] } }],
    ['자료가 없을 때', { data: null }],
])('%s null 을 준다', async (_name, body) => {
    expect(await fetchFrom(body).result).toBeNull()
})

test('숫자로 된 글자를 받고 없어도 되는 값은 null 로 둔다', async () => {
    const result = await fetchItem({ ltEpsd: '1210', rnk1WnAmt: '1102298407', winType0: undefined, winType1: null, sumWnNope: '' })

    expect({ id: 1, ...result }).toEqual({ ...EXPECTED_RESULT, winType0: null, winType1: null, totalWinners: null })
})

describe('형식이 다르면 어느 값인지 알리고 실패한다', () => {
    test.each([
        ['rnk1WnAmt', undefined],
        ['rnk2WnAmt', '많음'],
        ['rnk3WnNope', -1],
        ['tm1WnNo', 46],
        ['ltRflYmd', '260207'],
    ])('%s: %p', async (name, value) => {
        await expect(fetchItem({ [name]: value })).rejects.toThrow(name)
    })
})

test('오류 상태와 너무 큰 응답은 실패한다', async () => {
    await expect(fetchFrom({}, { status: 503 }).result).rejects.toThrow('503')
    await expect(fetchFrom('a'.repeat(512 * 1024)).result).rejects.toThrow('너무 크다')
})
