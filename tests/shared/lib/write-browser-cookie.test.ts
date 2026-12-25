import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'

const written: string[] = []

beforeEach(() => {
    Object.defineProperty(document, 'cookie', { configurable: true, set: (value: string) => written.push(value) })
})

afterEach(() => {
    Reflect.deleteProperty(document, 'cookie')
    Reflect.deleteProperty(window.location, 'protocol')
    written.length = 0
})

describe('writeBrowserCookie', () => {
    test('http 주소에서는 Secure 없이 쓴다', () => {
        writeBrowserCookie('site-locale', 'ja', 60)

        expect(written).toEqual(['site-locale=ja; Path=/; Max-Age=60; SameSite=Lax'])
    })

    test('https 주소에서는 Secure 를 붙인다', () => {
        Object.defineProperty(window.location, 'protocol', { configurable: true, value: 'https:' })
        writeBrowserCookie('site-locale', 'ja', 60)

        expect(written).toEqual(['site-locale=ja; Path=/; Max-Age=60; SameSite=Lax; Secure'])
    })

    test('JSON 처럼 구분 글자가 든 값은 인코딩한다', () => {
        writeBrowserCookie('preferences', '{"mode":"a;b"}', 60)

        expect(written).toEqual(['preferences=%7B%22mode%22%3A%22a%3Bb%22%7D; Path=/; Max-Age=60; SameSite=Lax'])
    })
})
