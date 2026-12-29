import { mock } from 'bun:test'
import * as navigation from 'next/navigation'
import { useSyncExternalStore } from 'react'

const CHANGE_EVENT = 'test-address-change'

const subscribe = (onChange: () => void) => {
    window.addEventListener(CHANGE_EVENT, onChange)
    window.addEventListener('popstate', onChange)
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange)
        window.removeEventListener('popstate', onChange)
    }
}

const useAddress = () =>
    useSyncExternalStore(
        subscribe,
        () => window.location.href,
        () => window.location.href,
    )

/** Lets `usePathname` and `useSearchParams` follow `pushState` and `replaceState`, as the router of Next does. Import the tested modules dynamically after this call. */
export const mockMemoNavigation = () => {
    const methods = ['pushState', 'replaceState'] as const
    methods.forEach((method) => {
        const change = window.history[method].bind(window.history)
        window.history[method] = (...values: Parameters<History['pushState']>) => {
            change(...values)
            window.dispatchEvent(new Event(CHANGE_EVENT))
        }
    })

    mock.module('next/navigation', () => ({
        ...navigation,
        useRouter: () => ({ refresh: mock() }),
        usePathname: () => new URL(useAddress()).pathname,
        useSearchParams: () => new URL(useAddress()).searchParams,
    }))
}
