/** Those who want to hear of something. `subscribe` returns what ends it, as `useSyncExternalStore` wants. */
export const createListeners = <News extends readonly unknown[] = []>() => {
    const listeners = new Set<(...news: News) => void>()

    return {
        subscribe: (listener: (...news: News) => void) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        notify: (...news: News) => listeners.forEach((listener) => listener(...news)),
    }
}
