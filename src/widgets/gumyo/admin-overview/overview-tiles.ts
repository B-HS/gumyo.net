import type { Dashboard } from '@entities/gumyo/dashboard/dashboard.schema'
import { formatFileSize } from '@shared/lib/format-file-size'
import { formatCount } from '@shared/ui/format-count'
import type { FactTile } from '@shared/ui/fact-tiles'

const METRIC_LIMIT = 4

const createTile = (id: string, label: string, value: number | undefined, href: string, format = formatCount) =>
    value === undefined ? [] : [{ id, label, value: format(value), isMuted: value === 0, href }]

/**
 * Turns the counts that the viewer may see into four `metrics`, the most telling first, and the `resources` that are left.
 */
export const createOverviewTiles = ({ counts, sessions, drive, logs, weather }: Dashboard) => {
    const candidates: FactTile[] = [
        ...createTile('users', '사용자', counts.users, '/admin/users'),
        ...createTile('sessions', '유효한 세션', sessions?.active, '/admin/sessions'),
        ...createTile('storage', '저장 용량', drive?.bytes, '/admin/drive/assets', formatFileSize),
        ...createTile('errors', '24시간 오류', logs?.errors24h, '/admin/logs?state=all&severityGte=40'),
        ...createTile('events24h', '24시간 이벤트', logs?.events24h, '/admin/logs?state=all'),
        ...createTile('weather', '24시간 날씨 요청', weather?.requests24h, '/admin/weather/logs'),
        ...createTile('weather-failed', '24시간 날씨 실패', weather?.failed24h, '/admin/weather/logs?failedOnly=true'),
        ...createTile('posts', '글', counts.posts, '/admin/blog/posts'),
        ...createTile('comments', '댓글', counts.comments, '/admin/blog/comments'),
        ...createTile('messages', '메시지', counts.messages, '/admin/messages'),
    ]
    const metrics = candidates.slice(0, METRIC_LIMIT)
    const resources: FactTile[] = [
        ...createTile('users', '사용자', counts.users, '/admin/users'),
        ...createTile('posts', '글', counts.posts, '/admin/blog/posts'),
        ...createTile('comments', '댓글', counts.comments, '/admin/blog/comments'),
        ...createTile('messages', '메시지', counts.messages, '/admin/messages'),
        ...createTile('mail', '메일 계정', counts.mailAccounts, '/admin/mail/accounts'),
        ...createTile('events', '일정', counts.events, '/admin/calendar/events'),
        ...createTile('assets', '파일', drive?.assets, '/admin/drive/assets'),
        ...createTile('resumes', '이력서', counts.resumes, '/admin/resumes'),
        ...createTile('spotify', 'Spotify 계정', counts.spotifyAccounts, '/admin/spotify/accounts'),
        ...createTile('api-tokens', 'API 토큰', counts.apiTokens, '/admin/api-tokens'),
    ]

    return { metrics, resources: resources.filter(({ id }) => metrics.every((metric) => metric.id !== id)) }
}
