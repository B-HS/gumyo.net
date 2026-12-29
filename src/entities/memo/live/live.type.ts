export type LiveEvent =
    /** The number of the last change of the user. It also comes first after each connection. */
    | { type: 'changed'; seq: number }
    /** Something in the space of somebody who shares pages with the user. */
    | { type: 'shared' }
    /** The user was told of something, or has read of it on another device. */
    | { type: 'notification' }
    /** Something in the calendar of the user, wherever it was changed. */
    | { type: 'calendar' }
    /** What the user has connected a page to. */
    | { type: 'connected'; pageId: string }
    /** Somebody has said something about a page that this tab listens for, or has taken it back. */
    | { type: 'thread'; pageId: string; threadId: string }
    /** Somebody is on a page that this tab listens for, or with `null` has left it. */
    | { type: 'presence'; userId: string; clientId: string; pageId: string; state: Uint8Array | null }
    /** What was written into a page that this tab listens for. */
    | { type: 'document'; pageId: string; revision: number; schemaVersion: number | null; update: Uint8Array }

type LiveHandlers = { onEvent: (event: LiveEvent) => void; onEnd: () => void }

/** Opens one connection. `onEnd` is called once when it breaks or the hub ends it. Returns what closes it without a call. */
export type ConnectPages = (pageIds: readonly string[], handlers: LiveHandlers) => () => void

/** `clientId` is the name of this tab, so that it does not hear of itself. */
export type ConnectLive = (pageIds: readonly string[], handlers: LiveHandlers, clientId: string) => () => void
