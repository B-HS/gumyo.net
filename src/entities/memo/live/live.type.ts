export type LiveEvent =
    /** The number of the last change of the user. It also comes first after each connection. */
    | { type: 'changed'; seq: number }
    /** Something in the space of somebody who shares pages with the user. */
    | { type: 'shared' }
    /** The user was told of something, or has read of it on another device. */
    | { type: 'notification' }
    /** Somebody has said something about a page that this tab listens for, or has taken it back. */
    | { type: 'thread'; pageId: string; threadId: string }
    /** What was written into a page that this tab listens for. */
    | { type: 'document'; pageId: string; revision: number; schemaVersion: number | null; update: Uint8Array }

/** Opens one connection. `onEnd` is called once when it breaks or the hub ends it. Returns what closes it without a call. */
export type ConnectLive = (pageIds: readonly string[], handlers: { onEvent: (event: LiveEvent) => void; onEnd: () => void }) => () => void
