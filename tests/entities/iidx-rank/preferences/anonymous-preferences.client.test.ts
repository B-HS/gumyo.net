import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { saveAnonymousPreferences, useAnonymousPreferences } from '@entities/iidx-rank/preferences/anonymous-preferences.client'
import { DEFAULT_DISPLAY_PREFERENCES } from '@shared/iidx-rank/constants/display'

const COOKIE_NAME = 'iidx-anonymous-display'
const STORAGE_KEY = 'iidx:anonymous-display:v1'
const COOKIE_VALUE = { versionDisplay: 'title', logoOpacity: 25 } as const
const STORED_VALUE = { versionDisplay: 'logo', logoOpacity: 40 } as const

const toCookie = (value: string) => `${COOKIE_NAME}=${encodeURIComponent(value)}`

const browserStorage = window.localStorage

const throwStorageError = () => {
    throw new DOMException('저장할 수 없다')
}

const blockStorage = () => Object.defineProperty(window, 'localStorage', { configurable: true, get: throwStorageError })

const blockCookie = () => Object.defineProperty(document, 'cookie', { configurable: true, get: () => '', set: () => undefined })

const readPreferences = () => renderHook(() => useAnonymousPreferences(null)).result.current.preferences

beforeEach(() => {
    window.localStorage.clear()
    document.cookie = `${COOKIE_NAME}=; Path=/; Max-Age=0`
})

afterEach(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => browserStorage })
    Reflect.deleteProperty(document, 'cookie')
})

describe('비로그인 표시 설정', () => {
    test('쿠키를 먼저 읽고, 맞지 않으면 저장소를 읽고, 둘 다 없으면 기본값이다', () => {
        expect(readPreferences()).toEqual(DEFAULT_DISPLAY_PREFERENCES)

        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(STORED_VALUE))
        document.cookie = `${toCookie('{')}; Path=/`
        expect(readPreferences()).toEqual(STORED_VALUE)

        document.cookie = `${toCookie(JSON.stringify(COOKIE_VALUE))}; Path=/`
        expect(readPreferences()).toEqual(COOKIE_VALUE)
    })

    test('쿠키가 지워졌으면 저장소의 값으로 다시 쓴다', () => {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(STORED_VALUE))
        readPreferences()

        expect(document.cookie).toContain(toCookie(JSON.stringify(STORED_VALUE)))
    })

    test('저장소의 값이 맞지 않으면 쿠키를 쓰지 않는다', () => {
        window.localStorage.setItem(STORAGE_KEY, '{}')
        readPreferences()

        expect(document.cookie).not.toContain(toCookie('{}'))
    })

    test('저장하면 쿠키와 저장소에 남고 화면이 바로 따라간다', () => {
        const { result } = renderHook(() => useAnonymousPreferences(null))
        act(() => expect(saveAnonymousPreferences(COOKIE_VALUE)).toBe(true))

        expect(result.current.preferences).toEqual(COOKIE_VALUE)
        expect(window.localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(COOKIE_VALUE))
        expect(document.cookie).toContain(toCookie(JSON.stringify(COOKIE_VALUE)))
    })

    test('저장소만 막히면 쿠키로 저장되고, 쿠키까지 막히면 false 다', () => {
        blockStorage()
        expect(saveAnonymousPreferences(COOKIE_VALUE)).toBe(true)

        blockCookie()
        expect(saveAnonymousPreferences(STORED_VALUE)).toBe(false)
    })
})
