import { afterEach, beforeEach } from 'bun:test'

type ObservedArea = { root: unknown; enter: () => void }

/**
 * Replaces `IntersectionObserver` for every test of the file. The list holds one entry for each observer made in the running test.
 * With `isAlwaysVisible` everything is in view, and an observer says so as soon as it begins, as a browser does.
 */
export const fakeIntersectionObserver = ({ isAlwaysVisible = false } = {}) => {
    const original = globalThis.IntersectionObserver
    const observers: ObservedArea[] = []

    beforeEach(() => {
        observers.length = 0
        class FakeObserver {
            private isDone = false
            private readonly enter: () => void

            constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
                const entry = { isIntersecting: true } as IntersectionObserverEntry
                this.enter = () => callback([entry], this as unknown as IntersectionObserver)
                observers.push({ root: options?.root, enter: this.enter })
            }
            observe() {
                if (isAlwaysVisible) setTimeout(() => !this.isDone && this.enter())
            }
            disconnect() {
                this.isDone = true
            }
        }
        globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver
    })

    afterEach(() => {
        globalThis.IntersectionObserver = original
    })

    return observers
}
