import { Bot, CalendarDays, FileUser, HardDrive, KeyRound, type LucideIcon, Mail, Music } from 'lucide-react'
import type { FC } from 'react'
import type { MyOverview } from '@entities/gumyo/my-overview/my-overview.schema'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { BarButton } from '@shared/ui/bar-button'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { AI_REAUTH_STATUS, isMailFailed } from '@widgets/gumyo/manage-overview/overview-attention'

type ServiceState = { status: Pick<StatusBadgeProps, 'tone' | 'label'>; description: string; action: { label: string; href: string } | null }
type Service = ServiceState & { name: string; Icon: LucideIcon }
type ServiceRowsProps = { overview: MyOverview }

const CONNECTED = { tone: 'success', label: '연결됨' } as const
const DISCONNECTED = { tone: 'neutral', label: '연결 안 됨' } as const
const DISABLED = { tone: 'neutral', label: '사용 중지' } as const
const SYNC_PENDING = { tone: 'neutral', label: '동기화 대기' } as const
const IN_USE = { tone: 'success', label: '사용 중' } as const
const EMPTY = { tone: 'neutral', label: '비어 있음' } as const
const UNAVAILABLE = {
    status: { tone: 'neutral', label: '설정 안 됨' },
    description: '아직 쓸 수 없습니다.',
    action: null,
} as const satisfies ServiceState

const formatUnits = (count: number) => `${formatCount(count)}개`

const getMailState = ({ services, mail }: MyOverview): ServiceState => {
    const href = '/manage/mail/accounts'
    const failedCount = mail.filter(isMailFailed).length
    const countText = `계정 ${formatUnits(mail.length)}`

    if (mail.length === 0)
        return {
            status: DISCONNECTED,
            description: services.googleMail.isConfigured ? '연결한 계정이 없습니다.' : 'Gmail 은 아직 쓸 수 없습니다.',
            action: { label: '계정 연결', href },
        }
    if (failedCount > 0)
        return {
            status: { tone: 'danger', label: '동기화 실패' },
            description: `${countText} · 실패 ${formatUnits(failedCount)}`,
            action: { label: '계정 확인', href },
        }

    const activeAccounts = mail.filter(({ isActive }) => isActive)
    const syncStatus = activeAccounts.some(({ lastSyncStatus }) => lastSyncStatus === 'success') ? CONNECTED : SYNC_PENDING
    return { status: activeAccounts.length > 0 ? syncStatus : DISABLED, description: countText, action: { label: '계정 보기', href } }
}

const getCalendarState = ({ counts: { events, calendarGroups } }: MyOverview): ServiceState => ({
    status: events > 0 ? IN_USE : EMPTY,
    description: `일정 ${formatUnits(events)} · 그룹 ${formatUnits(calendarGroups)}`,
    action: { label: events > 0 ? '일정 보기' : '일정 만들기', href: '/manage/calendar/events' },
})

const getDriveState = ({ counts: { assets, folders }, drive: { used, total } }: MyOverview): ServiceState => {
    const status = assets > 0 ? IN_USE : EMPTY

    return {
        status: used > 0 && used >= total ? { tone: 'danger', label: '용량 부족' } : status,
        description: `파일 ${formatUnits(assets)} · 폴더 ${formatUnits(folders)}`,
        action: { label: '파일 보기', href: '/manage/drive/assets' },
    }
}

const getResumeState = ({ counts: { resumes } }: MyOverview): ServiceState => ({
    status: resumes > 0 ? IN_USE : EMPTY,
    description: `이력서 ${formatUnits(resumes)}`,
    action: resumes > 0 ? { label: '이력서 보기', href: '/manage/resume' } : { label: '이력서 만들기', href: '/manage/resume/new' },
})

const getSpotifyState = ({ services, counts: { spotifyAccounts } }: MyOverview): ServiceState => {
    if (!services.spotify.isConfigured) return UNAVAILABLE

    const href = '/manage/connections/spotify'
    if (spotifyAccounts === 0) return { status: DISCONNECTED, description: '연결한 계정이 없습니다.', action: { label: '계정 연결', href } }
    return {
        status: { tone: 'neutral', label: '계정 있음' },
        description: `계정 ${formatUnits(spotifyAccounts)}`,
        action: { label: '계정 보기', href },
    }
}

const getAiState = ({ services, ai }: MyOverview): ServiceState => {
    if (!services.ai.isConfigured) return UNAVAILABLE

    const href = '/manage/connections/ai'
    const reauthCount = ai.filter(({ status }) => status === AI_REAUTH_STATUS).length
    const activeCount = ai.filter(({ status }) => status === 'active').length

    if (ai.length === 0) return { status: DISCONNECTED, description: '연결한 AI 가 없습니다.', action: { label: 'AI 연결', href } }
    if (reauthCount > 0)
        return {
            status: { tone: 'warning', label: '다시 로그인 필요' },
            description: `연결됨 ${formatUnits(activeCount)} · 끊김 ${formatUnits(reauthCount)}`,
            action: { label: '다시 로그인', href },
        }
    return {
        status: activeCount > 0 ? CONNECTED : DISABLED,
        description: `연결됨 ${formatUnits(activeCount)}`,
        action: { label: '연결 보기', href },
    }
}

const getKeyState = ({ counts: { apiTokens, weatherKeys, spotifyKeys, widgetTokens }, expiring }: MyOverview): ServiceState => {
    const href = '/manage/keys'
    const count = apiTokens + weatherKeys + spotifyKeys + widgetTokens
    const countText = `키 ${formatUnits(count)}`

    if (count === 0) return { status: EMPTY, description: '발급한 키가 없습니다.', action: { label: '키 발급', href } }
    if (expiring.length > 0)
        return {
            status: { tone: 'warning', label: '만료 임박' },
            description: `${countText} · 만료 임박 ${formatUnits(expiring.length)}`,
            action: { label: '키 확인', href },
        }
    return { status: IN_USE, description: countText, action: { label: '키 보기', href } }
}

const listServices = (overview: MyOverview): Service[] => [
    { name: '메일', Icon: Mail, ...getMailState(overview) },
    { name: '달력', Icon: CalendarDays, ...getCalendarState(overview) },
    { name: '파일', Icon: HardDrive, ...getDriveState(overview) },
    { name: '이력서', Icon: FileUser, ...getResumeState(overview) },
    { name: 'Spotify', Icon: Music, ...getSpotifyState(overview) },
    { name: 'AI', Icon: Bot, ...getAiState(overview) },
    { name: '키', Icon: KeyRound, ...getKeyState(overview) },
]

/** One 56px row for each service with its state and the one thing to do next. */
export const ServiceRows: FC<ServiceRowsProps> = ({ overview }) => (
    <RowList label='서비스' hasClosingLine={false}>
        {listServices(overview).map(({ name, Icon, status, description, action }) => (
            <ListRow
                key={name}
                title={name}
                description={description}
                leading={<Icon aria-hidden='true' className='size-4 text-muted-foreground' />}
                trailing={<StatusBadge {...status} className='whitespace-nowrap' />}
                action={
                    <div className='ms-3.5 flex w-24 *:flex-1'>
                        {action ? <BarButton href={action.href} label={action.label} aria-label={`${name} ${action.label}`} /> : null}
                    </div>
                }
            />
        ))}
    </RowList>
)
