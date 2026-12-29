/** Stands in for `EventSource`, which the DOM of the tests lacks. `tell` sends an event to every connection that is open. */
export const setUpFakeEventSource = () => {
    const sources = new Set<FakeEventSource>()
    const addresses: URL[] = []

    class FakeEventSource extends EventTarget {
        withCredentials: boolean

        constructor(url: string, { withCredentials = false } = {}) {
            super()
            this.withCredentials = withCredentials
            addresses.push(new URL(url))
            sources.add(this)
        }

        close() {
            sources.delete(this)
        }
    }

    Object.defineProperty(globalThis, 'EventSource', { configurable: true, writable: true, value: FakeEventSource })

    return {
        addresses,
        sources,
        tell: (name: string, data: unknown) =>
            sources.forEach((source) => source.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) }))),
        /** Breaks every connection. */
        fail: () => sources.forEach((source) => source.dispatchEvent(new Event('error'))),
    }
}
