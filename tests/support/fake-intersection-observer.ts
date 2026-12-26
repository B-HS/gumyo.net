import { afterEach, beforeEach } from 'bun:test'

type ObservedArea = { root: unknown; enter: () => void }

/** Replaces `IntersectionObserver` for every test of the file. The list holds one entry for each observer made in the running test. */
export const fakeIntersectionObserver = () => {
    const original = globalThis.IntersectionObserver
    const observers: ObservedArea[] = []

    beforeEach(() => {
        observers.length = 0
        class FakeObserver {
            constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
                const entry = { isIntersecting: true } as IntersectionObserverEntry
                observers.push({ root: options.root, enter: () => callback([entry], this as unknown as IntersectionObserver) })
            }
            observe() {}
            disconnect() {}
        }
        globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver
    })

    afterEach(() => {
        globalThis.IntersectionObserver = original
    })

    return observers
}
