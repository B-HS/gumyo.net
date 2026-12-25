import { describe, expect, test } from 'bun:test'
import { createRequestInit } from '@shared/api/create-request-init'

describe('createRequestInit', () => {
    test('기본은 본문 없는 GET 이다', () => {
        const init = createRequestInit()

        expect(init.method).toBe('GET')
        expect(init.headers.get('Accept')).toBe('application/json')
        expect(init.headers.has('Content-Type')).toBe(false)
        expect('body' in init).toBe(false)
        expect('signal' in init).toBe(false)
    })

    test('본문을 JSON 으로 바꾸고 undefined 인 칸은 뺀다', () => {
        const init = createRequestInit({ method: 'PATCH', body: { groupId: null, title: undefined } })

        expect(init).toMatchObject({ method: 'PATCH', body: '{"groupId":null}' })
        expect(init.headers.get('Content-Type')).toBe('application/json')
    })

    test('FormData 는 그대로 보내고 Content-Type 을 넣지 않는다', () => {
        const body = new FormData()
        const init = createRequestInit({ method: 'POST', body })

        expect(init).toMatchObject({ body })
        expect(init.headers.has('Content-Type')).toBe(false)
    })

    test('부르는 쪽의 머리글을 남긴다', () => {
        const init = createRequestInit({
            method: 'POST',
            body: {},
            headers: { 'X-Import-Channel': 'extension', 'Accept': 'text/event-stream', 'Content-Type': 'application/merge-patch+json' },
        })

        expect(init.headers.get('X-Import-Channel')).toBe('extension')
        expect(init.headers.get('Accept')).toBe('text/event-stream')
        expect(init.headers.get('Content-Type')).toBe('application/merge-patch+json')
    })

    test('취소 신호를 넘긴다', () => {
        const { signal } = new AbortController()

        expect(createRequestInit({ signal })).toMatchObject({ signal })
    })
})
