import { afterEach, describe, expect, mock, test } from 'bun:test'
import { createPresence, type Peer } from '@entities/memo/live/presence'
import type { SendPresence } from '@entities/memo/live/presence.api'
import { readPresence, type TextCursor, writePresence } from '@entities/memo/live/presence.schema'

const DELAYS = { move: 10, beat: 40, expire: 60 }
const HERE: TextCursor = { anchor: 'a', head: 'b' }
const THERE: TextCursor = { anchor: 'c', head: 'c' }

const stops: (() => void)[] = []

afterEach(() => stops.splice(0).forEach((stop) => stop()))

const setUp = ({ heardBy = 0, isHearing = true } = {}) => {
    const send = mock<SendPresence>(async () => heardBy)
    const presence = createPresence({ clientId: 'mine', send, delays: DELAYS, isHearing: () => isHearing })
    stops.push(presence.stop)
    const seen: (readonly Peer[])[] = []
    const cursor: { value: TextCursor | null } = { value: null }
    const leave = presence.join('plan', (peers) => seen.push(peers))
    presence.showCursor('plan', () => cursor.value)
    const hear = (state: Uint8Array | null, clientId = 'theirs') => presence.hear({ clientId, userId: 'user-2', pageId: 'plan', state })
    const getSent = () => send.mock.calls.map(([, , state]) => (state === null ? 'left' : readPresence(state)))
    return { presence, send, seen, cursor, leave, hear, getSent }
}

describe('presence', () => {
    test('says once that it is there, and is silent while nobody hears it', async () => {
        const { presence, send, cursor, leave } = setUp()
        expect(send.mock.calls.map(([clientId, pageId]) => [clientId, pageId])).toEqual([['mine', 'plan']])
        await Bun.sleep(0)
        cursor.value = HERE
        presence.move('plan')
        await Bun.sleep(DELAYS.beat * 2)
        leave()
        expect(send).toHaveBeenCalledTimes(1)
    })

    test('waits until the hub listens for the page', () => {
        const { presence, send } = setUp({ isHearing: false })
        expect(send).not.toHaveBeenCalled()
        presence.handleConnect(['other', 'plan'])
        expect(send).toHaveBeenCalledTimes(1)
    })

    test('answers somebody who has come, and shows them the cursor when it moves', async () => {
        const { presence, seen, cursor, hear, getSent } = setUp()
        await Bun.sleep(0)
        hear(writePresence(HERE))
        hear(writePresence(HERE))
        expect(seen).toEqual([[{ clientId: 'theirs', userId: 'user-2', cursor: HERE }]])

        await Bun.sleep(DELAYS.move * 2)
        expect(getSent()).toEqual([null, null])
        cursor.value = HERE
        presence.move('plan')
        cursor.value = THERE
        presence.move('plan')
        await Bun.sleep(DELAYS.move * 2)
        presence.move('plan')
        await Bun.sleep(DELAYS.move * 2)
        expect(getSent().filter((sent) => sent !== null)[0]).toEqual(THERE)
    })

    test('forgets who has left or is silent for long', async () => {
        const { seen, hear } = setUp()
        hear(writePresence(null))
        hear(null)
        expect(seen.at(-1)).toEqual([])
        hear(writePresence(null))
        expect(seen.at(-1)).toHaveLength(1)
        await Bun.sleep(DELAYS.expire * 3)
        expect(seen.at(-1)).toEqual([])
    })

    test('says goodbye to those who heard it, and comes back with the user', async () => {
        const { presence, hear, getSent, leave } = setUp({ heardBy: 1 })
        await Bun.sleep(0)
        presence.leave()
        hear(writePresence(HERE))
        await Bun.sleep(DELAYS.move * 2)
        expect(getSent()).toEqual([null, 'left'])
        presence.wake()
        await Bun.sleep(0)
        leave()
        expect(getSent()).toEqual([null, 'left', null, 'left'])
    })

    test('takes what it cannot read as somebody without a cursor', () => {
        const { seen, hear } = setUp()
        hear(new Uint8Array([1, 2, 3]))
        expect(seen.at(-1)).toEqual([{ clientId: 'theirs', userId: 'user-2', cursor: null }])
    })
})
