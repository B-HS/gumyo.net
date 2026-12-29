import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { ConnectPages } from '@entities/memo/live/live.type'
import { createLiveListener } from '@entities/memo/live/live-listener'

const DELAYS = { change: 5, pause: 10, retry: [10, 20] }

const stops: (() => void)[] = []

afterEach(() => stops.splice(0).forEach((stop) => stop()))

const setUp = () => {
    const close = mock()
    const connect = mock<ConnectPages>(() => close)
    const onEvent = mock()
    const onLost = mock()
    const onConnect = mock()
    const live = createLiveListener({ connect, delays: DELAYS, onEvent, onConnect, onLost })
    stops.push(live.stop)
    const getLast = () => connect.mock.calls.at(-1)!
    return {
        live,
        connect,
        close,
        onEvent,
        onLost,
        onConnect,
        getPages: () => getLast()[0],
        end: () => getLast()[1].onEnd(),
        tell: () => getLast()[1].onEvent({ type: 'changed', seq: 1 }),
    }
}

describe('the live connection', () => {
    test('connects again only for a page that it does not listen for, and once for several in a row', async () => {
        const { live, connect, close, getPages } = setUp()
        live.wake()
        live.setPages(['a'])
        live.setPages(['a', 'b'])
        live.setPages(['b'])
        await Bun.sleep(DELAYS.change * 3)
        expect(connect).toHaveBeenCalledTimes(2)
        expect(close).toHaveBeenCalledTimes(1)
        expect(getPages()).toEqual(['b'])

        live.setPages([])
        await Bun.sleep(DELAYS.change * 3)
        expect(connect).toHaveBeenCalledTimes(2)
    })

    test('says once that the hub has answered, and for which pages', () => {
        const { live, onConnect, tell, end } = setUp()
        live.setPages(['a'])
        live.wake()
        expect(live.isHearing('a')).toBe(false)
        tell()
        tell()
        expect(onConnect.mock.calls).toEqual([[['a']]])
        expect([live.isHearing('a'), live.isHearing('b')]).toEqual([true, false])
        end()
        expect(live.isHearing('a')).toBe(false)
    })

    test('ends some time after the page was hidden, and begins when it is back', async () => {
        const { live, connect, close } = setUp()
        live.wake()
        live.pause()
        live.wake()
        await Bun.sleep(DELAYS.pause * 2)
        expect(close).not.toHaveBeenCalled()

        live.pause()
        await Bun.sleep(DELAYS.pause * 2)
        expect(close).toHaveBeenCalledTimes(1)
        live.setPages(['a'])
        await Bun.sleep(DELAYS.change * 3)
        expect(connect).toHaveBeenCalledTimes(1)
        live.wake()
        expect(connect).toHaveBeenCalledTimes(2)
    })

    test('waits before it tries again, and says so after the second failure in a row', async () => {
        const { live, connect, onLost, end, tell } = setUp()
        live.wake()
        end()
        expect(connect).toHaveBeenCalledTimes(1)
        await Bun.sleep(30)
        expect(connect).toHaveBeenCalledTimes(2)
        expect(onLost).not.toHaveBeenCalled()
        end()
        expect(onLost).toHaveBeenCalledTimes(1)
        await Bun.sleep(45)
        expect(connect).toHaveBeenCalledTimes(3)
        tell()
        end()
        expect(onLost).toHaveBeenCalledTimes(1)
    })
})
