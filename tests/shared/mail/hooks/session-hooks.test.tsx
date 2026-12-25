import { afterAll, afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import { renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { SESSION_END_CHANNEL } from '@shared/mail/constants/site'

const RECENT_KEY = 'mail-recent-searches'
const SIGNAL_WAIT_MS = 20

const realNavigation = { ...navigation }
let pathname = '/ko/mail'

mock.module('next/navigation', () => ({ ...realNavigation, usePathname: () => pathname }))

const { useLoginSessionCleanup } = await import('@shared/mail/hooks/use-login-session-cleanup')
const { endSession } = await import('@shared/mail/lib/end-session')
const { useSessionEndListener } = await import('@shared/mail/hooks/use-session-end-listener')

const reloadSpy = spyOn(window.location, 'reload').mockImplementation(() => undefined)
const replaceSpy = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

beforeEach(() => {
    reloadSpy.mockClear()
    replaceSpy.mockClear()
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(['secret term']))
})

afterEach(() => window.localStorage.clear())

afterAll(() => {
    reloadSpy.mockRestore()
    replaceSpy.mockRestore()
    mock.module('next/navigation', () => realNavigation)
})

describe('useLoginSessionCleanup', () => {
    it('메일 화면에서는 최근 검색어를 그대로 둔다', async () => {
        pathname = '/ko/mail'
        renderHook(() => useLoginSessionCleanup())
        await wait(0)

        expect(window.localStorage.getItem(RECENT_KEY)).not.toBeNull()
        expect(reloadSpy).not.toHaveBeenCalled()
    })

    it('로그인 화면이 새 문서로 열리면 기록을 지우고 다시 읽지 않는다', async () => {
        pathname = '/ko/login'
        renderHook(() => useLoginSessionCleanup())

        await waitFor(() => expect(window.localStorage.getItem(RECENT_KEY)).toBeNull())
        await wait(0)
        expect(reloadSpy).not.toHaveBeenCalled()
    })

    it('앱 안에서 로그인 화면으로 넘어오면 메모리의 조회 캐시까지 버리도록 문서를 다시 읽는다', async () => {
        pathname = '/ko/mail'
        const { rerender } = renderHook(() => useLoginSessionCleanup())
        pathname = '/ko/login'
        rerender()

        await waitFor(() => expect(reloadSpy).toHaveBeenCalledTimes(1))
        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
    })
})

describe('useSessionEndListener', () => {
    it('이 탭에서 로그아웃하면 로그인 화면으로 한 번만 옮긴다', async () => {
        renderHook(() => useSessionEndListener())

        await endSession('ko')
        await wait(SIGNAL_WAIT_MS)

        expect(replaceSpy.mock.calls).toEqual([['/ko/login']])
    })

    it('다른 탭이 로그아웃하면 로그인 화면으로 옮기고 신호를 다시 보내지 않는다', async () => {
        const originalLang = document.documentElement.lang
        document.documentElement.lang = 'ko'
        const otherTab = new BroadcastChannel(SESSION_END_CHANNEL)
        const received = mock()
        otherTab.onmessage = received

        try {
            renderHook(() => useSessionEndListener())
            otherTab.postMessage(null)

            await waitFor(() => expect(replaceSpy.mock.calls).toEqual([['/ko/login']]))
            await wait(SIGNAL_WAIT_MS)
            expect(received).not.toHaveBeenCalled()
        } finally {
            otherTab.close()
            document.documentElement.lang = originalLang
        }
    })
})
