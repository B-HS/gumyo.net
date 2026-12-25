/**
 * Creates a minimal publish/subscribe channel that carries events from non-React code to a subscriber.
 * @returns `emit` to publish an event and `subscribe` to listen, which returns the unsubscribe function
 */
export const createEventChannel = <Event>() => {
    const listeners = new Set<(event: Event) => void>()

    return {
        emit: (event: Event) => listeners.forEach((listener) => listener(event)),
        subscribe: (listener: (event: Event) => void) => {
            listeners.add(listener)

            return () => {
                listeners.delete(listener)
            }
        },
    }
}
