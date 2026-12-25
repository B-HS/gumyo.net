import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { fetchJson, fetchText, TemporaryFetchError } from '@scripts/trender/http'

const URL_OK = 'https://example.com/a'
const OVER_LIMIT_BYTES = 10 * 1024 * 1024 + 1
const SHIFT_JIS_NIHON = new Uint8Array([0x93, 0xfa, 0x96, 0x7b])

const stubFetch = (...responses: (() => Response)[]) => {
    const queue = [...responses]
    const requested: string[] = []
    const reply = async (input: Parameters<typeof fetch>[0]) => {
        requested.push(String(input))
        const next = queue.shift()
        if (!next) throw new Error('준비하지 않은 요청이다')
        return next()
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(reply, { preconnect: fetch.preconnect }))
    return requested
}

const redirectTo = (location: string) => () => new Response(null, { status: 302, headers: { location } })
const throwTimeout = () => {
    throw new DOMException('시간 초과', 'TimeoutError')
}

beforeEach(() => {
    spyOn(Bun, 'sleep').mockResolvedValue(undefined)
})

afterEach(() => mock.restore())

test.each([
    ['429', () => new Response('', { status: 429 })],
    ['503', () => new Response('', { status: 503 })],
    ['시간 초과', throwTimeout],
])('%s 는 한 번 더 부른다', async (_, fail) => {
    const requested = stubFetch(fail, () => new Response('본문'))
    expect(await fetchText(URL_OK)).toBe('본문')
    expect(requested).toHaveLength(2)
    expect(Bun.sleep).toHaveBeenCalledWith(2000)

    const failed = stubFetch(fail, fail)
    await expect(fetchText(URL_OK)).rejects.toBeInstanceOf(TemporaryFetchError)
    expect(failed).toHaveLength(2)
})

test('404 는 다시 부르지 않는다', async () => {
    const requested = stubFetch(() => new Response('', { status: 404 }))
    await expect(fetchText(URL_OK)).rejects.not.toBeInstanceOf(TemporaryFetchError)
    expect(requested).toHaveLength(1)
})

test('10MiB 를 넘는 응답은 실패다', async () => {
    stubFetch(() => new Response(new Uint8Array(OVER_LIMIT_BYTES)))
    await expect(fetchText(URL_OK)).rejects.toThrow('넘는다')
})

test('상대 주소로 이동하고, 내부 주소로는 이동하지 않는다', async () => {
    expect(stubFetch(redirectTo('/b'), () => new Response('b'))).toEqual([])
    expect(await fetchText(URL_OK)).toBe('b')

    for (const location of [
        'http://127.0.0.1/',
        'http://2130706433/',
        'http://169.254.169.254/latest',
        'http://192.168.0.1/',
        'http://[::1]/',
        'http://[::ffff:10.0.0.1]/',
        'http://localhost:3000/',
        'http://metadata.google.internal/',
        'file:///etc/hosts',
    ]) {
        const requested = stubFetch(redirectTo(location))
        await expect(fetchText(URL_OK)).rejects.toThrow('읽')
        expect(requested).toEqual([URL_OK])
    }
})

test('공개된 IP 주소는 읽는다', async () => {
    stubFetch(redirectTo('http://[2606:4700::1111]/'), redirectTo('http://93.184.215.14/'), () => new Response('ok'))
    expect(await fetchText(URL_OK)).toBe('ok')
})

test('끝없는 이동은 실패다', async () => {
    stubFetch(...Array.from({ length: 20 }, () => redirectTo('/again')))
    await expect(fetchText(URL_OK)).rejects.toThrow('이동')
})

test('머리글이나 문서에 적힌 글자 집합으로 읽는다', async () => {
    const withHead = (head: string) => new Uint8Array([...new TextEncoder().encode(head), ...SHIFT_JIS_NIHON])

    stubFetch(
        () => new Response(SHIFT_JIS_NIHON, { headers: { 'content-type': 'text/html; charset=cp932' } }),
        () => new Response(withHead('<meta charset="Shift_JIS">'), { headers: { 'content-type': 'text/html' } }),
        () => new Response(withHead('<?xml version="1.0" encoding="Shift_JIS"?>'), { headers: { 'content-type': 'text/xml' } }),
        () => new Response('日本', { headers: { 'content-type': 'text/html; charset=nothing' } }),
    )
    for (let count = 0; count < 4; count += 1) expect(await fetchText(URL_OK)).toEndWith('日本')
})

test('JSON 의 모양이 다르면 실패다', async () => {
    stubFetch(
        () => Response.json({ id: 1 }),
        () => Response.json({ id: 'a' }),
    )
    const schema = z.object({ id: z.number() })
    expect(await fetchJson(URL_OK, schema)).toEqual({ id: 1 })
    await expect(fetchJson(URL_OK, schema)).rejects.toThrow()
})
