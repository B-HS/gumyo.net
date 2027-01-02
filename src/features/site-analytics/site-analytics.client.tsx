'use client'

import Script from 'next/script'
import { type FC, useEffect, useRef, useState } from 'react'
import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { useSitePathname } from '@shared/hooks/use-site-pathname'

type SiteAnalyticsProps = {
    site: SiteId
    measurementId: string
    nonce?: string
    /** Pages that are left out, with everything below them. */
    excludedPaths?: readonly string[]
}

type Gtag = (...args: readonly unknown[]) => void

declare global {
    interface Window {
        gtag?: Gtag
    }
}

/** The title of a page arrives a moment after its path. */
const TITLE_SETTLE_MS = 300
const READY_EVENT = 'tag_ready'
const SCRIPT_URL = 'https://www.googletagmanager.com/gtag/js'

const toSwitchName = (measurementId: string) => `ga-disable-${measurementId}`

/** The tag takes `arguments` only, so its function cannot be an arrow function. */
const createInitScript = (measurementId: string) =>
    [
        `window['${toSwitchName(measurementId)}']=true`,
        'window.dataLayer=window.dataLayer||[]',
        'window.gtag=function(){window.dataLayer.push(arguments)}',
        "window.gtag('js',new Date())",
        `window.gtag('config','${measurementId}')`,
    ].join(';')

const isBelow = (pathname: string, parent: string) => pathname === parent || pathname.startsWith(`${parent}/`)

const withoutQuery = (url: string) => url.split(/[?#]/, 1)[0]

/**
 * Counts visits with Google Analytics, on the real address of the site only. Queries are left out, because they hold what
 * people searched for. The tag counts a page by itself as soon as it loads, query included, whatever it is told. So it starts
 * switched off, and is switched on once it has answered that it is past that point. Its stream must not count history changes.
 */
export const SiteAnalytics: FC<SiteAnalyticsProps> = ({ site, measurementId, nonce, excludedPaths = [] }) => {
    const isAsked = useRef(false)
    const previousLocation = useRef<string | null>(null)
    const [isReady, setIsReady] = useState(false)
    const pathname = useSitePathname()
    const isHydrated = useIsHydrated()
    const isCounted = isHydrated && window.location.origin === getSiteConfig(site).origin && !excludedPaths.some((path) => isBelow(pathname, path))

    useEffect(() => {
        if (!isCounted || isAsked.current) return
        isAsked.current = true
        window.gtag?.('event', READY_EVENT, { send_to: measurementId, event_callback: () => setIsReady(true) })
    }, [isCounted, measurementId])

    useEffect(() => {
        if (!isReady) return
        if (!isCounted) {
            Reflect.set(window, toSwitchName(measurementId), true)
            return
        }

        const timer = setTimeout(() => {
            const page = {
                page_location: `${window.location.origin}${pathname}`,
                page_title: document.title,
                page_referrer: previousLocation.current ?? withoutQuery(document.referrer),
            }
            window.gtag?.('set', page)
            Reflect.set(window, toSwitchName(measurementId), false)
            window.gtag?.('event', 'page_view', page)
            previousLocation.current = page.page_location
        }, TITLE_SETTLE_MS)
        return () => clearTimeout(timer)
    }, [isReady, isCounted, measurementId, pathname])

    if (!isCounted) return null

    return (
        <>
            <Script id='site-analytics-init' nonce={nonce} dangerouslySetInnerHTML={{ __html: createInitScript(measurementId) }} />
            <Script id='site-analytics' nonce={nonce} src={`${SCRIPT_URL}?id=${measurementId}`} />
        </>
    )
}
