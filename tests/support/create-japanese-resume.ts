import { createEmptyCareerHistory, createEmptyJapaneseResume } from '@entities/japanese-resume/japanese-resume-content.schema'

const TIMESTAMP = '2026-12-25T00:30:00.000Z'

export const createResumeSummary = (id: number, type: 'resume' | 'cv' | 'web') => ({
    id,
    userId: 'user-1',
    type,
    title: `시험 문서 ${id}`,
    isPublic: false,
    isShownOnSite: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
})

export const createJapaneseResumeContent = () => ({
    ...createEmptyJapaneseResume(),
    name: '見本 花子',
    name_furigana: 'みほん はなこ',
    birthday_year: '平成6',
    birthday_month: '4',
    birthday_day: '2',
    contact: { furigana: 'みほんけん', postal: '000-0000', address: '見本県見本市1-2-3', phone: '000-0000-0000', email: 'hanako@example.com' },
    history: [{ year: '令和3', month: '4', content: '株式会社サンプル 入社' }],
})

export const createCareerHistoryContent = () => ({
    ...createEmptyCareerHistory(),
    name: '見本 花子',
    overview: [{ title: '株式会社サンプル', period: '2021年4月 ～ 現在', content: '画面の開発', tech_stack: 'TypeScript' }],
})
