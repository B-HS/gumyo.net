import type { MyOverview } from '@entities/gumyo/my-overview/my-overview.schema'
import { AI_PROVIDER_LABEL } from '@features/gumyo/ai-connection/ai-provider-label.constant'
import type { StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

type OverviewAttentionItem = Pick<StatusBadgeProps, 'tone'> & {
    id: string
    title: string
    stateLabel: string
    href: string
    time: { prefix: string; value: string } | null
}

export const AI_REAUTH_STATUS = 'reauth_required'

const KEY_KIND = {
    apiToken: { label: 'API 토큰', href: '/manage/api-tokens' },
    weatherKey: { label: '날씨 키', href: '/manage/keys?kind=weather' },
    spotifyKey: { label: 'Spotify 키', href: '/manage/keys?kind=spotify' },
} as const satisfies Record<MyOverview['expiring'][number]['kind'], { label: string; href: string }>

const PROVIDER_LABEL = new Map<string, string>(Object.entries(AI_PROVIDER_LABEL))

export const isMailFailed = ({ isActive, lastSyncStatus }: MyOverview['mail'][number]) => isActive && lastSyncStatus === 'error'

/**
 * Lists what the user has to fix: AI connections that need a new login, active mail accounts that failed to synchronize, and keys about to expire.
 * The hub decides which keys are close to expiring. AI connections are left out while the hub cannot connect any.
 */
export const listOverviewAttention = ({ services, ai, mail, expiring }: MyOverview): OverviewAttentionItem[] => [
    ...ai
        .filter(({ status }) => services.ai.isConfigured && status === AI_REAUTH_STATUS)
        .map(({ id, provider }) => ({
            id: `ai-${id}`,
            tone: 'warning' as const,
            title: `AI 연결 · ${PROVIDER_LABEL.get(provider) ?? provider}`,
            stateLabel: '다시 로그인 필요',
            href: '/manage/connections/ai',
            time: null,
        })),
    ...mail.filter(isMailFailed).map(({ id, email, lastSyncAt }) => ({
        id: `mail-${id}`,
        tone: 'danger' as const,
        title: `메일 · ${email}`,
        stateLabel: '동기화 실패',
        href: `/manage/mail/accounts/${id}`,
        time: lastSyncAt === null ? null : { prefix: '마지막 동기화', value: lastSyncAt },
    })),
    ...expiring.map(({ kind, id, name, expiresAt }) => ({
        id: `${kind}-${id}`,
        tone: 'warning' as const,
        title: `${KEY_KIND[kind].label} · ${name || '이름 없음'}`,
        stateLabel: '만료 임박',
        href: KEY_KIND[kind].href,
        time: { prefix: '만료', value: expiresAt },
    })),
]
