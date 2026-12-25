import type { ResumeLang } from '@shared/resume/constants/site'

type ResumeMessages = {
    goToTop: string
    languages: string
    notifications: string
    closeNotification: string
    errorTitle: string
    errorDescription: string
    retry: string
    retrying: string
}

export const RESUME_MESSAGES = {
    ko: {
        goToTop: '맨 위로',
        languages: '이력서 언어',
        notifications: '알림',
        closeNotification: '알림 닫기',
        errorTitle: '이력서를 불러오지 못했습니다',
        errorDescription: '잠시 뒤에 다시 시도해 주세요.',
        retry: '다시 시도',
        retrying: '다시 불러오는 중',
    },
    en: {
        goToTop: 'Back to top',
        languages: 'Resume language',
        notifications: 'Notifications',
        closeNotification: 'Close notification',
        errorTitle: 'Could not load the resume',
        errorDescription: 'Please try again in a moment.',
        retry: 'Try again',
        retrying: 'Loading again',
    },
    jp: {
        goToTop: 'ページの先頭へ',
        languages: '履歴書の言語',
        notifications: '通知',
        closeNotification: '通知を閉じる',
        errorTitle: '履歴書を読み込めませんでした',
        errorDescription: 'しばらくしてからもう一度お試しください。',
        retry: '再試行',
        retrying: '再読み込み中',
    },
} as const satisfies Record<ResumeLang, ResumeMessages>
