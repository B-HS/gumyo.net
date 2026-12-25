/** Returns true to stop the move before the router sees it. */
export type HistoryMoveHandler = () => boolean

const handlers = new Set<HistoryMoveHandler>()

const stopMove = (event: PopStateEvent) => {
    if ([...handlers].some((handler) => handler())) event.stopImmediatePropagation()
}

/**
 * Starts listening to the back and forward buttons. Browsers call the listeners of `window` in the order they were added, even for the capture phase,
 * so `src/instrumentation-client.ts` calls this before the router adds its own. Calling it again changes nothing.
 */
export const installHistoryGate = () => window.addEventListener('popstate', stopMove, true)

/** Adds a handler that can stop a move of the back and forward buttons, and returns what removes it. */
export const addHistoryMoveHandler = (handler: HistoryMoveHandler) => {
    installHistoryGate()
    handlers.add(handler)
    return () => {
        handlers.delete(handler)
    }
}
