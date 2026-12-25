import type { ResumeType } from '@entities/gumyo/resume-document/resume-content.schema'

export const RESUME_TYPE_LABEL = {
    resume: '일본식 이력서',
    cv: '경력 기술서',
    web: '웹 이력서',
} as const satisfies Record<ResumeType, string>

export const SHOWN_ON_SITE_LABEL = '사이트에 표시 중'
