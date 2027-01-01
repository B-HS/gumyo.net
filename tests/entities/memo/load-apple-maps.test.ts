import { afterEach, expect, mock, test } from 'bun:test'
import type { AppleMaps } from '@entities/memo/maps/apple-maps.type'
import { loadAppleMaps } from '@entities/memo/maps/load-apple-maps'
import { setUpFakeAppleMaps } from '@tests/support/fake-apple-maps'

const originalAppend = document.head.append

afterEach(() => {
    document.head.append = originalAppend
    globalThis.mapkit = undefined
})

/** Answers as soon as the script is on the page. */
const answerScript = (answer: () => void) => {
    const scripts: HTMLScriptElement[] = []
    document.head.append = (...nodes) => {
        scripts.push(...nodes.filter((node) => node instanceof HTMLScriptElement))
        queueMicrotask(answer)
    }
    return scripts
}

test('스크립트를 한 번만 부르고 받은 토큰으로 연다', async () => {
    const { maps } = setUpFakeAppleMaps()
    globalThis.mapkit = undefined
    const tokens: string[] = []
    const init: AppleMaps['init'] = ({ authorizationCallback }) => authorizationCallback((token) => tokens.push(token))
    const scripts = answerScript(() => {
        globalThis.mapkit = { ...maps, init }
        globalThis.onAppleMapsLoad?.()
    })

    const loaded = await loadAppleMaps({ token: 'the-token', language: 'ko', onRefuse: () => undefined })
    expect(await loadAppleMaps({ token: 'the-token', language: 'ko', onRefuse: () => undefined })).toBe(loaded)
    expect(scripts.map(({ src, dataset }) => [src, dataset.libraries])).toEqual([
        ['https://cdn.apple-mapkit.com/mk/6/mapkit.core.js', 'map,services'],
    ])
    expect(tokens).toEqual(['the-token'])
})

test('불러오지 못하면 오류로 끝난다', async () => {
    answerScript(() => globalThis.onAppleMapsLoad?.())
    await expect(loadAppleMaps({ token: 'the-token', language: 'ko', onRefuse: () => undefined })).rejects.toThrow('MapKit JS')
})

test('Apple 이 토큰을 받지 않을 때만 알린다', async () => {
    const { maps } = setUpFakeAppleMaps()
    globalThis.mapkit = undefined
    const target = new EventTarget()
    answerScript(() => {
        globalThis.mapkit = { ...maps, addEventListener: target.addEventListener.bind(target) }
        globalThis.onAppleMapsLoad?.()
    })
    const onRefuse = mock()
    await loadAppleMaps({ token: 'the-token', language: 'ko', onRefuse })

    target.dispatchEvent(Object.assign(new Event('error'), { status: 'Network Error' }))
    expect(onRefuse).not.toHaveBeenCalled()
    target.dispatchEvent(Object.assign(new Event('error'), { status: 'Unauthorized' }))
    expect(onRefuse).toHaveBeenCalledTimes(1)
})
