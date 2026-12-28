import { expect, test } from 'bun:test'
import type { MyOverview } from '@entities/gumyo/my-overview/my-overview.schema'
import { listOverviewAttention } from '@widgets/gumyo/manage-overview/overview-attention'

const SYNCED_AT = '2026-12-24T00:00:00.000Z'
const EXPIRES_AT = '2026-12-30T00:00:00.000Z'
const OVERVIEW: MyOverview = {
    services: { ai: { isConfigured: true }, spotify: { isConfigured: true }, googleMail: { isConfigured: true } },
    ai: [
        { id: 1, provider: 'codex', status: 'active', statusDetail: null },
        { id: 2, provider: 'anthropic', status: 'reauth_required', statusDetail: 'expired' },
        { id: 3, provider: 'ollama', status: 'disabled', statusDetail: null },
    ],
    mail: [
        { id: 1, email: 'ok@example.com', isActive: true, lastSyncAt: SYNCED_AT, lastSyncStatus: 'success' },
        { id: 2, email: 'failed@example.com', isActive: true, lastSyncAt: SYNCED_AT, lastSyncStatus: 'error' },
        { id: 3, email: 'off@example.com', isActive: false, lastSyncAt: null, lastSyncStatus: 'error' },
        { id: 4, email: 'new@example.com', isActive: true, lastSyncAt: null, lastSyncStatus: null },
    ],
    drive: { used: 0, total: 0 },
    counts: {
        apiTokens: 0,
        weatherKeys: 1,
        spotifyKeys: 0,
        widgetTokens: 0,
        spotifyAccounts: 0,
        events: 0,
        calendarGroups: 0,
        folders: 0,
        assets: 0,
        resumes: 0,
    },
    expiring: [
        { kind: 'weatherKey', id: 1, name: null, expiresAt: EXPIRES_AT },
        { kind: 'apiToken', id: 2, name: '동기화', expiresAt: EXPIRES_AT },
    ],
}

test('끊긴 AI 연결, 켜진 계정의 메일 동기화 실패, 곧 만료되는 키만 고른다', () => {
    expect(listOverviewAttention(OVERVIEW).map(({ title, stateLabel, href }) => [title, stateLabel, href])).toEqual([
        ['AI 연결 · Anthropic', '다시 로그인 필요', '/manage/connections/ai'],
        ['메일 · failed@example.com', '동기화 실패', '/manage/mail/accounts/2'],
        ['날씨 키 · 이름 없음', '만료 임박', '/manage/keys?kind=weather'],
        ['API 토큰 · 동기화', '만료 임박', '/manage/api-tokens'],
    ])
})

test('AI 가 설정되지 않은 hub 에서는 다시 로그인하라고 하지 않는다', () => {
    const items = listOverviewAttention({ ...OVERVIEW, services: { ...OVERVIEW.services, ai: { isConfigured: false } } })
    expect(items.map(({ id }) => id)).toEqual(['mail-2', 'weatherKey-1', 'apiToken-2'])
})
