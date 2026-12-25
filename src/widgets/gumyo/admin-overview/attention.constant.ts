/** What the hub counts as work to do, from the most urgent. Each address lists what was counted. */
export const ATTENTION_ITEMS = [
    { kind: 'unresolvedErrors', label: '미해결 오류', tone: 'danger', toneLabel: '오류', href: '/admin/logs?state=unresolved&severityGte=40' },
    {
        kind: 'failedMailSyncs',
        label: '실패한 메일 동기화',
        tone: 'danger',
        toneLabel: '오류',
        href: '/admin/mail/accounts?isActive=true&lastSyncStatus=error',
    },
    { kind: 'aiReauth', label: '다시 로그인할 AI 연결', tone: 'warning', toneLabel: '주의', href: '/admin/ai/providers?status=reauth_required' },
    {
        kind: 'weatherKeysNearLimit',
        label: '한도에 가까운 날씨 키',
        tone: 'warning',
        toneLabel: '주의',
        href: '/admin/weather/keys?sort=usage&order=desc',
    },
    { kind: 'scheduledPosts', label: '예약 글', tone: 'neutral', toneLabel: '예정', href: '/admin/blog/posts?status=scheduled' },
] as const
