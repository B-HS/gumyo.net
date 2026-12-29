import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { connectLive } from '@entities/memo/live/connect-live'
import { toBase64 } from '@shared/memo/lib/base64'
import { setUpFakeEventSource } from '@tests/support/fake-event-source'

beforeEach(() => {
    spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
    mock.restore()
})

const setUp = () => {
    const server = setUpFakeEventSource()
    const onEvent = mock()
    const onEnd = mock()
    const close = connectLive(['a', 'b'], { onEvent, onEnd }, 'this-tab')
    return { ...server, onEvent, onEnd, close }
}

test('listens for the pages with the cookie of the user, and reads what comes', () => {
    const { addresses, sources, tell, onEvent } = setUp()
    expect(addresses.map(({ pathname, searchParams }) => [pathname, searchParams.get('pages'), searchParams.get('clientId')])).toEqual([
        ['/api/memo/events', 'a,b', 'this-tab'],
    ])
    expect([...sources].map(({ withCredentials }) => withCredentials)).toEqual([true])

    tell('changed', { seq: 3 })
    tell('document', { pageId: 'a', revision: 2, update: toBase64(new Uint8Array([1, 2])) })
    tell('changed', { seq: 'three' })
    tell('presence', { clientId: 'c' })
    tell('presence', { userId: 'u', clientId: 'c', pageId: 'a', state: toBase64(new Uint8Array([3])) })
    tell('presence', { userId: 'u', clientId: 'c', pageId: 'a', state: null })
    expect(onEvent.mock.calls).toEqual([
        [{ type: 'changed', seq: 3 }],
        [{ type: 'document', pageId: 'a', revision: 2, schemaVersion: null, update: new Uint8Array([1, 2]) }],
        [{ type: 'presence', userId: 'u', clientId: 'c', pageId: 'a', state: new Uint8Array([3]) }],
        [{ type: 'presence', userId: 'u', clientId: 'c', pageId: 'a', state: null }],
    ])
})

test('says once that it ended, and nothing when it was closed here', () => {
    const { tell, fail, sources, onEnd } = setUp()
    tell('bye', {})
    fail()
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(sources.size).toBe(0)

    const other = setUp()
    other.close()
    other.fail()
    expect(other.onEnd).not.toHaveBeenCalled()
})
