import { expect, test } from 'bun:test'
import { fitsFilter, isWebhookAddress } from '@entities/memo/webhook/webhook'
import { DELIVERY_STATUSES } from '@entities/memo/webhook/webhook.schema'
import { parseMemoRoute } from '@shared/memo/lib/memo-route'

test('암호화된 주소만 받는다', () => {
    expect(['https://example.com/hooks?x=1', 'https://hooks.example.com:8443/a'].every(isWebhookAddress)).toBe(true)
    expect(['http://example.com', 'example.com', 'https://user:password@example.com', 'https://'].some(isWebhookAddress)).toBe(false)
})

test('보내는 중인 것은 기다리는 것으로 본다', () => {
    const list = (filter: Parameters<typeof fitsFilter>[1]) => DELIVERY_STATUSES.filter((status) => fitsFilter({ status }, filter))
    expect(list('all')).toEqual([...DELIVERY_STATUSES])
    expect(list('waiting')).toEqual(['waiting', 'sending'])
    expect(list('failed')).toEqual(['failed'])
})

test('웹훅의 주소를 읽는다', () => {
    const parse = (pathname: string) => parseMemoRoute(pathname, new URLSearchParams())
    expect(parse('/app/settings/webhooks')).toEqual({ type: 'webhooks', webhookId: null })
    expect(parse('/app/settings/webhooks/bot')).toEqual({ type: 'webhooks', webhookId: 'bot' })
    expect(parse('/app/settings/webhooks/bot/more')).toBeNull()
    expect(parse('/app/settings')).toBeNull()
})
