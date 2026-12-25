import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import { localizedFrom } from '@entities/web-resume/localized-text'

const company = {
    name: localizedFrom('회사'),
    period: localizedFrom('2024 - 2026'),
    location: localizedFrom('서울'),
    role: localizedFrom('개발자'),
    projects: [
        { title: localizedFrom('프로젝트'), description: [localizedFrom('설명')], skills: ['TypeScript'], site: 'https://example.com/project' },
    ],
}

export const createWebResume = (changes: Partial<WebResumeData> = {}): WebResumeData => ({
    profile: {
        firstName: '길동',
        lastName: '홍',
        firstNameReading: localizedFrom('Gildong'),
        lastNameReading: localizedFrom('Hong'),
        jobTitle: localizedFrom('개발자'),
        birthday: localizedFrom('2000'),
        location: localizedFrom('서울'),
        email: 'user@example.com',
        github: 'https://example.com/github',
        blog: 'https://example.com',
        introduce: [localizedFrom('소개')],
    },
    seo: { title: localizedFrom('이력서'), description: localizedFrom('이력서') },
    labels: {
        workExperience: localizedFrom('경력'),
        projects: localizedFrom('프로젝트'),
        skills: localizedFrom('기술'),
        etc: localizedFrom('기타'),
    },
    workExperiences: [company],
    personalProjects: company,
    skillGroups: [{ name: localizedFrom('언어'), items: ['TypeScript'] }],
    additionalExperiences: [{ period: localizedFrom('2025'), description: localizedFrom('발표') }],
    customSections: [{ label: localizedFrom('수상'), items: [{ period: localizedFrom('2026'), description: localizedFrom('대회') }] }],
    ...changes,
})
