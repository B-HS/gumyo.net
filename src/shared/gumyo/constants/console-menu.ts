import {
    Bot,
    CalendarDays,
    FileUser,
    HardDrive,
    KeyRound,
    LayoutDashboard,
    Mail,
    MessageSquare,
    Newspaper,
    ScrollText,
    Users,
    type LucideIcon,
} from 'lucide-react'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import type { ConsolePermission } from '@shared/gumyo/lib/console-permission'

export type ConsoleTab = { label: string; href: string; permission?: ConsolePermission }
export type ConsoleMenu = { label: string; Icon: LucideIcon; tabs: readonly ConsoleTab[] }

export const CONSOLE_MENUS: Readonly<Record<ConsoleSection, readonly ConsoleMenu[]>> = {
    admin: [
        {
            label: '현황',
            Icon: LayoutDashboard,
            tabs: [{ label: '현황', href: '/admin', permission: 'dashboard:read' }],
        },
        {
            label: '사용자',
            Icon: Users,
            tabs: [
                { label: '사용자', href: '/admin/users', permission: 'user:list' },
                { label: '세션', href: '/admin/sessions', permission: 'session:list' },
                { label: 'API 토큰', href: '/admin/api-tokens', permission: 'api-token:read' },
                { label: '요청 한도', href: '/admin/api-tokens/limits', permission: 'api-token:read' },
            ],
        },
        {
            label: '블로그',
            Icon: Newspaper,
            tabs: [
                { label: '글', href: '/admin/blog/posts', permission: 'post:read' },
                { label: '댓글', href: '/admin/blog/comments', permission: 'comment:read' },
                { label: '분류', href: '/admin/blog/taxonomy', permission: 'taxonomy:read' },
                { label: '이미지', href: '/admin/blog/images', permission: 'image:read' },
                { label: '링크', href: '/admin/blog/links', permission: 'site:read' },
            ],
        },
        {
            label: '메시지',
            Icon: MessageSquare,
            tabs: [
                { label: '메시지', href: '/admin/messages', permission: 'message:read' },
                { label: '팔로우', href: '/admin/messages/follows', permission: 'message:read' },
            ],
        },
        {
            label: '메일',
            Icon: Mail,
            tabs: [
                { label: '계정', href: '/admin/mail/accounts', permission: 'mail:read' },
                { label: '동기화', href: '/admin/mail/sync', permission: 'mail:read' },
                { label: '첨부', href: '/admin/mail/uploads', permission: 'mail:read' },
            ],
        },
        {
            label: '달력',
            Icon: CalendarDays,
            tabs: [
                { label: '일정', href: '/admin/calendar/events', permission: 'calendar:read' },
                { label: '그룹', href: '/admin/calendar/groups', permission: 'calendar:read' },
                { label: '구독', href: '/admin/calendar/subscriptions', permission: 'calendar:read' },
                { label: '삭제 기록', href: '/admin/calendar/deleted', permission: 'calendar:read' },
            ],
        },
        {
            label: '파일',
            Icon: HardDrive,
            tabs: [
                { label: '파일', href: '/admin/drive/assets', permission: 'drive:read' },
                { label: '폴더', href: '/admin/drive/folders', permission: 'drive:read' },
                { label: '이동 기록', href: '/admin/drive/lifecycle-logs', permission: 'drive:read' },
                { label: '예전 주소', href: '/admin/drive/addresses', permission: 'drive:read' },
            ],
        },
        {
            label: '이력서',
            Icon: FileUser,
            tabs: [{ label: '이력서', href: '/admin/resumes', permission: 'resume:read' }],
        },
        {
            label: 'AI',
            Icon: Bot,
            tabs: [
                { label: '연결', href: '/admin/ai/providers', permission: 'ai:read' },
                { label: '대화', href: '/admin/ai/sessions', permission: 'ai:read' },
                { label: '프롬프트', href: '/admin/ai/prompts', permission: 'ai:read' },
            ],
        },
        {
            label: '로그',
            Icon: ScrollText,
            tabs: [
                { label: '이벤트', href: '/admin/logs', permission: 'log:read' },
                { label: '요청', href: '/admin/logs/requests', permission: 'log:read' },
                { label: '수집 토큰', href: '/admin/metrics/tokens', permission: 'metrics:read' },
                { label: '수집 기기', href: '/admin/metrics/devices', permission: 'metrics:read' },
                { label: '수집 기록', href: '/admin/metrics/logs', permission: 'metrics:read' },
            ],
        },
    ],
    manage: [
        {
            label: '현황',
            Icon: LayoutDashboard,
            tabs: [{ label: '현황', href: '/manage' }],
        },
        {
            label: '메일',
            Icon: Mail,
            tabs: [
                { label: '계정', href: '/manage/mail/accounts' },
                { label: '동기화 기록', href: '/manage/mail/sync' },
                { label: '올린 첨부', href: '/manage/mail/uploads' },
            ],
        },
        {
            label: '달력',
            Icon: CalendarDays,
            tabs: [
                { label: '일정', href: '/manage/calendar/events' },
                { label: '그룹', href: '/manage/calendar/groups' },
                { label: '구독 주소', href: '/manage/calendar/subscription' },
            ],
        },
        {
            label: '파일',
            Icon: HardDrive,
            tabs: [
                { label: '파일', href: '/manage/drive/assets' },
                { label: '폴더', href: '/manage/drive/folders' },
            ],
        },
        {
            label: '이력서',
            Icon: FileUser,
            tabs: [{ label: '이력서', href: '/manage/resume' }],
        },
        {
            label: 'AI 연결',
            Icon: Bot,
            tabs: [{ label: 'AI 연결', href: '/manage/connections/ai' }],
        },
        {
            label: 'API 토큰',
            Icon: KeyRound,
            tabs: [{ label: 'API 토큰', href: '/manage/api-tokens' }],
        },
    ],
}
