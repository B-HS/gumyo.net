export const THREAD_ATTRIBUTE = 'data-thread-id'

/** The conversation about the text that was pressed. */
export const readPressedThread = (target: EventTarget | null) =>
    target instanceof Element ? (target.closest(`[${THREAD_ATTRIBUTE}]`)?.getAttribute(THREAD_ATTRIBUTE) ?? null) : null
