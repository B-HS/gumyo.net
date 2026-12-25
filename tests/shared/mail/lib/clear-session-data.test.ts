import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import { waitFor } from '@testing-library/react'
import { SESSION_END_CHANNEL } from '@shared/mail/constants/site'
import { clearSessionData } from '@shared/mail/lib/clear-session-data'
import { endSession } from '@shared/mail/lib/end-session'

const RECENT_KEY = 'mail-recent-searches'
const VIEW_MODE_KEY = 'mail-view-mode'

const realCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches')
const mockDelete = mock<(name: string) => Promise<boolean>>(async () => true)

const stubCaches = (keys: () => Promise<string[]>) =>
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: { keys, delete: mockDelete } })

beforeEach(() => {
    mockDelete.mockClear()
    window.localStorage.clear()
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(['secret term']))
    window.localStorage.setItem(VIEW_MODE_KEY, 'bottom')
    stubCaches(async () => ['mail-pwa-v1', 'mail-pwa-v2', 'other-app'])
})

afterEach(() => {
    window.localStorage.clear()
    if (realCaches) Object.defineProperty(globalThis, 'caches', realCaches)
    else Reflect.deleteProperty(globalThis, 'caches')
})

describe('clearSessionData', () => {
    it('최근 검색어를 지우고 화면 설정은 남긴다', async () => {
        await clearSessionData()

        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
        expect(window.localStorage.getItem(VIEW_MODE_KEY)).toBe('bottom')
    })

    it('이 앱의 서비스 워커 캐시를 버전과 관계없이 지운다', async () => {
        await clearSessionData()

        expect(mockDelete.mock.calls.map(([name]) => name)).toEqual(['mail-pwa-v1', 'mail-pwa-v2'])
    })

    it('캐시 저장소를 쓸 수 없어도 예외를 던지지 않는다', async () => {
        stubCaches(async () => {
            throw new Error('denied')
        })

        await clearSessionData()

        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
    })
})

describe('endSession', () => {
    it('기록을 지운 뒤 로그인 화면을 새 문서로 연다', async () => {
        const replaceSpy = spyOn(window.location, 'replace').mockImplementation(() => undefined)

        await endSession('ko')

        const targets = replaceSpy.mock.calls.map(([url]) => url)
        replaceSpy.mockRestore()
        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
        expect(mockDelete).toHaveBeenCalledTimes(2)
        expect(targets).toEqual(['/ko/login'])
    })

    it('다른 탭에 로그아웃을 한 번 알린다', async () => {
        const replaceSpy = spyOn(window.location, 'replace').mockImplementation(() => undefined)
        const otherTab = new BroadcastChannel(SESSION_END_CHANNEL)
        const received = mock()
        otherTab.onmessage = received

        await endSession('ko')
        await waitFor(() => expect(received).toHaveBeenCalledTimes(1))

        otherTab.close()
        replaceSpy.mockRestore()
    })
})
