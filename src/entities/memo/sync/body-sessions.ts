import * as Y from 'yjs'

export type MemoBody = {
    /**
     * `missing` means that this device has no copy and could not get one. `outdated` means that the hub has a kind of block that this screen does not know.
     * `locked` means that the password is needed first.
     */
    status: 'loading' | 'ready' | 'missing' | 'outdated' | 'locked'
    document: Y.Doc | null
    /** The code of the hub for what it does not take. The edits wait on this device until the user tries again or gives them up. */
    refusal: string | null
}

export type BodySession = {
    body: MemoBody
    listeners: Set<() => void>
    revision: number
    /** While the user composes a character, what comes from elsewhere has to wait. It would break the character apart. */
    held: Uint8Array[] | null
}

type BodySessionsOptions<Session> = {
    /** Begins a session, with its id in `sessions`, for the first who listens. */
    open: (pageId: string) => Session
    /** Ends a session that nobody listens to any more. */
    close: (pageId: string, session: Session) => void
}

/** The origin of changes that were not written on this screen. */
export const RECEIVED = 'received'
export const INITIAL_BODY: MemoBody = { status: 'loading', document: null, refusal: null }

/** The bodies that are open on this screen, with who listens to them and what the hub has refused. How they are stored and sent is up to the store. */
export const createBodySessions = <Session extends BodySession>({ open, close }: BodySessionsOptions<Session>) => {
    const sessions = new Map<string, Session>()
    const refusals = new Map<string, string>()

    const show = (session: Session, changes: Partial<MemoBody>) => {
        session.body = { ...session.body, ...changes }
        session.listeners.forEach((listener) => listener())
    }

    const receive = (session: Session, updates: readonly Uint8Array[]) => {
        const { document } = session.body
        if (document === null) return
        if (session.held !== null) session.held = [...session.held, ...updates]
        else updates.forEach((update) => Y.applyUpdate(document, update, RECEIVED))
    }

    return {
        sessions,
        refusals,
        show,
        receive,
        refuse: (pageId: string, code: string, changes: Partial<MemoBody> = {}) => {
            refusals.set(pageId, code)
            const session = sessions.get(pageId)
            if (session !== undefined) show(session, { ...changes, refusal: code })
        },
        /** Lets the edits of a body go to the hub once more. */
        forgetRefusal: (pageId: string) => {
            refusals.delete(pageId)
            const session = sessions.get(pageId)
            if (session !== undefined) show(session, { refusal: null })
        },
        /** What both kinds of stores offer to a screen. */
        view: {
            getBody: (pageId: string) => sessions.get(pageId)?.body ?? INITIAL_BODY,
            /** Keeps the body open as long as someone listens. A listener may come back at once, as React does. */
            subscribe: (pageId: string, listener: () => void) => {
                const { listeners } = sessions.get(pageId) ?? open(pageId)
                listeners.add(listener)
                return () => {
                    listeners.delete(listener)
                    setTimeout(() => {
                        const current = sessions.get(pageId)
                        if (listeners.size === 0 && current?.listeners === listeners) close(pageId, current)
                    })
                }
            },
            receiveEdit: (pageId: string, update: Uint8Array) => {
                const session = sessions.get(pageId)
                if (session !== undefined) receive(session, [update])
            },
            /** Keeps back what comes from elsewhere, or lets it in. */
            setHeld: (pageId: string, isHeld: boolean) => {
                const session = sessions.get(pageId)
                if (session === undefined || (session.held !== null) === isHeld) return
                const held = session.held ?? []
                session.held = isHeld ? [] : null
                receive(session, held)
            },
        },
    }
}
