import { afterEach, describe, expect, mock, test } from 'bun:test'
import { createAnswerMarkdown, linkCitations, readCitation } from '@entities/memo/ask/answer-text'
import type { AskSource } from '@entities/memo/ask/ask.schema'
import { EVERYWHERE, readAskRange, toAskScope, toRangeKey } from '@entities/memo/ask/ask-scope'
import { askLocalModel, listLocalModels, toLocalAddress } from '@entities/memo/ask/local-model'
import { stubHub } from '@tests/support/stub-hub'

const createSource = (number: number, pageId: string, pageTitle: string | null): AskSource => ({
    number,
    pageId,
    pageTitle,
    blockId: null,
    quote: null,
})
const SOURCES = [createSource(1, 'meeting', '주간 [회의록]'), createSource(2, 'server', '홈서버 견적'), createSource(3, 'meeting', '주간 [회의록]')]
const MODEL = { address: 'http://localhost:11434', key: 'secret', modelId: 'llama' }

afterEach(() => mock.restore())

describe('답의 번호', () => {
    test('출처가 있는 번호만 링크가 되고 코드와 링크는 그대로다', () => {
        expect(linkCitations('금요일 [1][3]. 없음 [9]. [2](https://example.com) `a[1]`', SOURCES)).toBe(
            '금요일 [1](#memo-source-1)[3](#memo-source-3). 없음 [9]. [2](https://example.com) `a[1]`',
        )
        expect(linkCitations('```\nlist[1]\n```\n끝 [2]', SOURCES)).toBe('```\nlist[1]\n```\n끝 [2](#memo-source-2)')
        expect(readCitation('#memo-source-12')).toBe(12)
        expect(readCitation('https://example.com')).toBeNull()
        expect(readCitation(null)).toBeNull()
    })

    test('메모에 넣을 때는 번호를 빼고 나온 메모를 한 번씩 적는다', () => {
        expect(createAnswerMarkdown({ content: '금요일이다 [1][3].\n\n값은 `a[1]` [2].', sources: SOURCES }, '출처')).toBe(
            '금요일이다.\n\n값은 `a[1]`.\n\n출처: [주간 \\[회의록\\]](/app/p/meeting), [홈서버 견적](/app/p/server)',
        )
        expect(createAnswerMarkdown({ content: '없다', sources: [createSource(1, 'gone', null)] }, '출처')).toBe('없다')
    })
})

describe('질문의 범위', () => {
    test('고른 것을 hub 의 모양으로 쓰고 그대로 읽는다', () => {
        const ranges = [EVERYWHERE, { type: 'page', pageId: 'a' }, { type: 'folder', folderId: 'work' }, { type: 'tag', name: '회의' }] as const
        ranges.forEach((range) => expect(readAskRange(toAskScope(range))).toEqual(range))
        expect(ranges.map(toRangeKey)).toEqual(['all:', 'page:a', 'folder:work', 'tag:회의'])
        expect(toAskScope({ type: 'folder', folderId: 'work' })).toEqual({
            filter: { match: 'all', conditions: [{ field: 'folder', operator: 'any_of', value: ['work'] }] },
        })
    })

    test('다른 프로그램이 정한 범위는 모른다고 한다', () => {
        expect(readAskRange({})).toEqual(EVERYWHERE)
        expect(readAskRange({ pageIds: ['a', 'b'] })).toBeNull()
        expect(readAskRange({ pageIds: [] })).toBeNull()
        expect(readAskRange({ filter: { match: 'all', conditions: [{ field: 'pinned', operator: 'is', value: true }] } })).toBeNull()
    })
})

describe('이 컴퓨터의 AI', () => {
    test('이 컴퓨터의 주소만 받는다', () => {
        expect(toLocalAddress(' http://localhost:11434/v1/ ')).toBe('http://localhost:11434')
        expect(toLocalAddress('http://127.0.0.1:1234')).toBe('http://127.0.0.1:1234')
        expect(toLocalAddress('http://192.168.0.4:1234')).toBeNull()
        expect(toLocalAddress('https://example.com')).toBeNull()
        expect(toLocalAddress('localhost')).toBeNull()
    })

    test('모델의 목록을 읽고, 답을 조각으로 받는다', async () => {
        const chunks = ['금요', '일'].map((content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`)
        const calls = stubHub(({ path }) =>
            path === '/v1/models' ? Response.json({ data: [{ id: 'llama' }] }) : new Response(`${chunks.join('')}data: [DONE]\n\n`),
        )
        expect(await listLocalModels(MODEL)).toEqual(['llama'])

        const pieces: string[] = []
        const { signal } = new AbortController()
        expect(await askLocalModel(MODEL, [{ role: 'user', content: '언제?' }], { signal, onDelta: (text) => pieces.push(text) })).toBe('금요일')
        expect(pieces).toEqual(['금요', '일'])
        expect(calls[1]?.headers.get('Authorization')).toBe('Bearer secret')
        expect(calls[1]?.init.credentials).toBeUndefined()
    })

    test('닿지 않는 것과 거절한 것을 가린다', async () => {
        stubHub(() => {
            throw new TypeError('Failed to fetch')
        })
        expect(listLocalModels(MODEL)).rejects.toMatchObject({ code: 'LOCAL_MODEL_UNREACHABLE' })
        mock.restore()
        stubHub(() => new Response('', { status: 401 }))
        expect(listLocalModels(MODEL)).rejects.toMatchObject({ code: 'LOCAL_MODEL_REFUSED' })
    })
})
