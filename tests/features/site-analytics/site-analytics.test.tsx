import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, render } from '@testing-library/react'
import * as navigation from 'next/navigation'

const usePathname = mock(() => '/')

mock.module('next/navigation', () => ({ ...navigation, usePathname }))
mock.module('next/script', () => ({ default: ({ id, src }: { id: string; src?: string }) => <i data-script={id} data-src={src} /> }))

const { SiteAnalytics } = await import('@features/site-analytics/site-analytics.client')

const MEASUREMENT_ID = 'G-TEST'
const SETTLED_MS = 350

const gtag = mock<(...args: readonly unknown[]) => void>(() => undefined)
const originalUrl = window.location.href

const open = (url: string) => {
    const { pathname } = new URL(url)
    Reflect.get(window, 'happyDOM').setURL(url)
    usePathname.mockReturnValue(pathname)
    return <SiteAnalytics site='trender' measurementId={MEASUREMENT_ID} excludedPaths={['/login', '/bookmarks']} />
}

const answer = () =>
    act(async () => {
        const ready = gtag.mock.calls.find(([, name]) => name === 'tag_ready')?.[2]
        if (ready instanceof Object && 'event_callback' in ready && typeof ready.event_callback === 'function') ready.event_callback()
    })

const isSwitchedOff = () => Reflect.get(window, `ga-disable-${MEASUREMENT_ID}`)

const readViews = () =>
    gtag.mock.calls.filter(([command, name]) => command === 'event' && name === 'page_view').map(([, name, page]) => ({ name, page }))
const readScripts = (container: HTMLElement) => [...container.querySelectorAll('[data-script]')].map((script) => script.getAttribute('data-src'))

describe('SiteAnalytics', () => {
    beforeEach(() => {
        gtag.mockClear()
        window.gtag = gtag
        document.title = '기사'
    })
    afterEach(() => {
        delete window.gtag
        Reflect.get(window, 'happyDOM').setURL(originalUrl)
    })

    test('검색어를 빼고 페이지를 알리며, 옮겨 가면 앞 페이지를 함께 알린다', async () => {
        const { container, rerender } = render(open('https://trend.gumyo.net/article?q=secret'))
        await Bun.sleep(SETTLED_MS)
        expect(readViews()).toEqual([])
        await answer()
        await Bun.sleep(SETTLED_MS)
        rerender(open('https://trend.gumyo.net/report'))
        await Bun.sleep(SETTLED_MS)

        expect(readScripts(container)).toEqual([null, `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`])
        expect(readViews()).toEqual([
            { name: 'page_view', page: { page_location: 'https://trend.gumyo.net/article', page_title: '기사', page_referrer: '' } },
            {
                name: 'page_view',
                page: { page_location: 'https://trend.gumyo.net/report', page_title: '기사', page_referrer: 'https://trend.gumyo.net/article' },
            },
        ])
        expect(JSON.stringify(gtag.mock.calls)).not.toContain('secret')
    })

    test('빼기로 한 페이지에서는 불러오지 않고, 옮겨 가면 끈다', async () => {
        const { container, rerender } = render(open('https://trend.gumyo.net/bookmarks/3'))
        await Bun.sleep(SETTLED_MS)
        expect(readScripts(container)).toEqual([])
        expect(gtag).not.toHaveBeenCalled()

        rerender(open('https://trend.gumyo.net/bookmarks-guide'))
        await answer()
        await Bun.sleep(SETTLED_MS)
        expect(isSwitchedOff()).toBe(false)
        expect(readViews()).toHaveLength(1)

        rerender(open('https://trend.gumyo.net/login'))
        await Bun.sleep(SETTLED_MS)
        expect(isSwitchedOff()).toBe(true)
        expect(readViews()).toHaveLength(1)
    })

    test('운영 주소가 아니면 아무것도 하지 않는다', async () => {
        const { container } = render(open('http://trend.localhost:3000/article'))
        await Bun.sleep(SETTLED_MS)

        expect(readScripts(container)).toEqual([])
        expect(readViews()).toEqual([])
    })
})
