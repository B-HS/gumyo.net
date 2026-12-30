import { expect, test } from 'bun:test'
import { isWebhookAddress } from '@entities/memo/webhook/webhook'
import { SETTINGS_SECTIONS } from '@shared/memo/constants/settings-section'
import { createSettingsHref, parseMemoRoute } from '@shared/memo/lib/memo-route'

test('암호화된 주소만 받는다', () => {
    expect(['https://example.com/hooks?x=1', 'https://hooks.example.com:8443/a'].every(isWebhookAddress)).toBe(true)
    expect(['http://example.com', 'example.com', 'https://user:password@example.com', 'https://'].some(isWebhookAddress)).toBe(false)
})

test('웹훅의 주소를 읽는다', () => {
    const parse = (pathname: string) => parseMemoRoute(pathname, new URLSearchParams())
    expect(parse('/app/settings/webhooks')).toEqual({ type: 'settings', section: 'webhooks', webhookId: null })
    expect(parse('/app/settings/webhooks/bot')).toEqual({ type: 'settings', section: 'webhooks', webhookId: 'bot' })
    expect(parse('/app/settings/webhooks/bot/more')).toBeNull()
})

test('설정의 항목마다 주소가 있다', () => {
    const parse = (pathname: string) => parseMemoRoute(pathname, new URLSearchParams())
    expect(parse('/app/settings')).toEqual({ type: 'settings', section: null, webhookId: null })
    expect(SETTINGS_SECTIONS.map((section) => parse(createSettingsHref(section)))).toEqual(
        SETTINGS_SECTIONS.map((section) => ({ type: 'settings', section, webhookId: null })),
    )
    expect(createSettingsHref('general', 'contents')).toBe('/app/settings/general#setting-contents')
    expect(parse('/app/settings/unknown')).toBeNull()
})
