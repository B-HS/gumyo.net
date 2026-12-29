import type { ConnectLive, LiveEvent } from '@entities/memo/live/live.type'

export type LiveDelays = {
    /** After the last change of the pages, so that a walk through the list connects once. */
    change: number
    /** After the page was hidden. */
    pause: number
    /** After each connection in a row that broke. */
    retry: readonly number[]
}

type LiveListenerOptions = {
    connect: ConnectLive
    delays: LiveDelays
    onEvent: (event: LiveEvent) => void
    /** Two connections in a row broke. The hub does not say why, so a request has to find out. */
    onLost: () => void
}

const MAX_PAGES = 20
const LOST_COUNT = 2
const JITTER_MIN = 0.5

/** Makes a hub that has just started not hear from everybody at once. */
const spread = (delay: number) => delay * (JITTER_MIN + Math.random())

/** Keeps one connection to the hub while the page is visible. A tab in the background holds none, because each one costs the hub memory. */
export const createLiveListener = ({ connect, delays, onEvent, onLost }: LiveListenerOptions) => {
    const live: {
        isAwake: boolean
        pageIds: readonly string[]
        heardIds: readonly string[]
        close: (() => void) | null
        failureCount: number
        connectTimer: ReturnType<typeof setTimeout> | undefined
        pauseTimer: ReturnType<typeof setTimeout> | undefined
    } = { isAwake: false, pageIds: [], heardIds: [], close: null, failureCount: 0, connectTimer: undefined, pauseTimer: undefined }

    const disconnect = () => {
        clearTimeout(live.connectTimer)
        live.close?.()
        live.close = null
    }

    const connectNow = () => {
        disconnect()
        live.heardIds = live.pageIds
        live.close = connect(live.heardIds, {
            onEvent: (event) => {
                live.failureCount = 0
                onEvent(event)
            },
            onEnd: () => {
                live.close = null
                const delay = delays.retry[Math.min(live.failureCount, delays.retry.length - 1)] ?? 0
                live.failureCount += 1
                live.connectTimer = setTimeout(connectNow, spread(delay))
                if (live.failureCount === LOST_COUNT) onLost()
            },
        })
    }

    return {
        /** Connects, or goes on after `pause`. */
        wake: () => {
            clearTimeout(live.pauseTimer)
            live.isAwake = true
            if (live.close !== null) return
            live.failureCount = 0
            connectNow()
        },
        pause: () => {
            clearTimeout(live.pauseTimer)
            live.pauseTimer = setTimeout(() => {
                live.isAwake = false
                disconnect()
            }, delays.pause)
        },
        /** The pages whose text should come at once. A page that was closed stays until the next connection. */
        setPages: (pageIds: readonly string[]) => {
            live.pageIds = pageIds.slice(-MAX_PAGES)
            if (!live.isAwake || live.close === null || live.pageIds.every((id) => live.heardIds.includes(id))) return
            clearTimeout(live.connectTimer)
            live.connectTimer = setTimeout(connectNow, delays.change)
        },
        stop: () => {
            clearTimeout(live.pauseTimer)
            live.isAwake = false
            disconnect()
        },
    }
}
