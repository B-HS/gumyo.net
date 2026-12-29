import type { SendPresence } from '@entities/memo/live/presence.api'
import { readPresence, type TextCursor, writePresence } from '@entities/memo/live/presence.schema'

/** Another tab on the same page, of somebody else or of the user. */
export type Peer = { clientId: string; userId: string; cursor: TextCursor | null }

export type PresenceDelays = {
    /** Between two messages about a cursor that moves. */
    move: number
    /** Between two messages while nothing happens. The hub keeps nothing, so somebody who came later would not know. */
    beat: number
    /** How long somebody counts as there without a message. */
    expire: number
}

export type PresenceEvent = { clientId: string; userId: string; pageId: string; state: Uint8Array | null }

type PresenceOptions = {
    clientId: string
    send: SendPresence
    delays: PresenceDelays
    /** Whether the hub tells this tab what happens on the page. Before that, nobody could answer. */
    isHearing: (pageId: string) => boolean
}

type ReadCursor = () => TextCursor | null

type Room = {
    listeners: Set<(peers: readonly Peer[]) => void>
    peers: ReadonlyMap<string, Peer & { heardAt: number }>
    readCursor: ReadCursor
    /** Others have heard the last message. While nobody has, nothing is sent. */
    isHeard: boolean
    sent: string | null
    moveTimer: ReturnType<typeof setTimeout> | undefined
    beatTimer: ReturnType<typeof setTimeout> | undefined
}

const NO_CURSOR: ReadCursor = () => null

const isSamePlace = (one: TextCursor | null, other: TextCursor | null) => one?.anchor === other?.anchor && one?.head === other?.head

/** Knows who else is on the open pages, and shows them where the user is. It is silent while the user is alone. */
export const createPresence = ({ clientId, send, delays, isHearing }: PresenceOptions) => {
    const rooms = new Map<string, Room>()
    const presence = { isAway: false }

    const setPeers = (room: Room, peers: Room['peers']) => {
        room.peers = peers
        const shown = [...peers.values()].map(({ clientId: peerId, userId, cursor }) => ({ clientId: peerId, userId, cursor }))
        room.listeners.forEach((listener) => listener(shown))
    }

    const clearTimers = (room: Room) => {
        clearTimeout(room.moveTimer)
        clearTimeout(room.beatTimer)
        room.moveTimer = undefined
        room.beatTimer = undefined
    }

    const isCompany = (room: Room) => room.isHeard || room.peers.size > 0

    const dropSilent = (room: Room) => {
        const oldest = Date.now() - delays.expire
        const present = [...room.peers].filter(([, { heardAt }]) => heardAt >= oldest)
        if (present.length < room.peers.size) setPeers(room, new Map(present))
    }

    const tell = async (pageId: string, room: Room) => {
        clearTimers(room)
        const cursor = room.readCursor()
        room.sent = JSON.stringify(cursor)
        const heardBy = await send(clientId, pageId, writePresence(cursor)).catch(() => 0)
        if (rooms.get(pageId) !== room || presence.isAway) return
        room.isHeard = heardBy > 0
        if (!isCompany(room) || room.beatTimer !== undefined) return
        room.beatTimer = setTimeout(() => {
            room.beatTimer = undefined
            dropSilent(room)
            if (isCompany(room)) void tell(pageId, room)
        }, delays.beat)
    }

    const tellSoon = (pageId: string, room: Room, isNeeded: () => boolean) => {
        if (room.moveTimer !== undefined || presence.isAway) return
        room.moveTimer = setTimeout(() => {
            room.moveTimer = undefined
            if (isNeeded()) void tell(pageId, room)
        }, delays.move)
    }

    const sayGoodbye = (pageId: string, room: Room) => {
        clearTimers(room)
        if (isCompany(room)) void send(clientId, pageId, null).catch(() => 0)
        room.isHeard = false
    }

    const tellAll = (pageIds: readonly string[]) =>
        pageIds.forEach((pageId) => {
            const room = rooms.get(pageId)
            if (room !== undefined) void tell(pageId, room)
        })

    return {
        /** Comes onto a page. `onPeers` gets the others there. Returns what leaves it. */
        join: (pageId: string, onPeers: (peers: readonly Peer[]) => void) => {
            const known = rooms.get(pageId)
            const room: Room = known ?? {
                listeners: new Set(),
                peers: new Map(),
                readCursor: NO_CURSOR,
                isHeard: false,
                sent: null,
                moveTimer: undefined,
                beatTimer: undefined,
            }
            room.listeners.add(onPeers)
            if (known === undefined) {
                rooms.set(pageId, room)
                if (isHearing(pageId) && !presence.isAway) void tell(pageId, room)
            }
            return () => {
                room.listeners.delete(onPeers)
                if (room.listeners.size > 0) return
                rooms.delete(pageId)
                sayGoodbye(pageId, room)
            }
        },
        /** Says where the cursor of the user is read from. It is only read when others are there. Returns what ends it. */
        showCursor: (pageId: string, readCursor: ReadCursor) => {
            const room = rooms.get(pageId)
            if (room !== undefined) room.readCursor = readCursor
            return () => {
                if (room?.readCursor === readCursor) room.readCursor = NO_CURSOR
            }
        },
        /** The cursor may have moved. */
        move: (pageId: string) => {
            const room = rooms.get(pageId)
            if (room === undefined || !isCompany(room)) return
            tellSoon(pageId, room, () => JSON.stringify(room.readCursor()) !== room.sent)
        },
        hear: ({ clientId: peerId, userId, pageId, state }: PresenceEvent) => {
            const room = rooms.get(pageId)
            if (room === undefined || peerId === clientId) return
            const known = room.peers.get(peerId)
            if (state === null) {
                if (known !== undefined) setPeers(room, new Map([...room.peers].filter(([id]) => id !== peerId)))
                return
            }
            const cursor = readPresence(state)
            const peer = { clientId: peerId, userId, cursor, heardAt: Date.now() }
            const peers = new Map([...room.peers, [peerId, peer] as const])
            if (known !== undefined && isSamePlace(known.cursor, cursor)) room.peers = peers
            else setPeers(room, peers)
            if (known === undefined) tellSoon(pageId, room, () => true)
        },
        /** The hub has begun to tell what happens on these pages. */
        handleConnect: (pageIds: readonly string[]) => {
            if (!presence.isAway) tellAll(pageIds)
        },
        wake: () => {
            if (!presence.isAway) return
            presence.isAway = false
            tellAll([...rooms.keys()].filter(isHearing))
        },
        /** The user has left the page, but may come back. */
        leave: () => {
            presence.isAway = true
            rooms.forEach((room, pageId) => sayGoodbye(pageId, room))
        },
        stop: () => {
            rooms.forEach((room, pageId) => sayGoodbye(pageId, room))
            rooms.clear()
        },
    }
}
