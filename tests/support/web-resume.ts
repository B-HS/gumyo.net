import { localizedFrom } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeCompany, WebResumeProfile } from '@entities/web-resume/web-resume.type'
import type { AdditionalExperienceLabels } from '@features/web-resume/additional-experience'
import type { IntroduceLabels } from '@features/web-resume/introduce'
import type { ResumeSectionLabels } from '@features/web-resume/section'
import type { SectionHeaderLabels } from '@features/web-resume/section-header'
import type { SkillsLabels } from '@features/web-resume/skills'

export const createLocalizedText = (value: string): LocalizedText => ({ ko: value, en: `${value} en`, jp: `${value} jp` })

export const RESUME_PROFILE: WebResumeProfile = {
    firstName: '하늘',
    lastName: '김',
    firstNameReading: createLocalizedText('Haneul'),
    lastNameReading: createLocalizedText('Kim'),
    jobTitle: createLocalizedText('개발자'),
    birthday: createLocalizedText('경력 6년'),
    location: createLocalizedText('서울'),
    email: 'haneul@example.com',
    github: 'https://example.com/hn',
    blog: 'https://blog.example.com',
    introduce: [createLocalizedText('첫 줄'), createLocalizedText('둘째 줄')],
}

export const RESUME_COMPANY: WebResumeCompany = {
    name: createLocalizedText('하늘연구소'),
    period: createLocalizedText('2023'),
    location: localizedFrom('서울'),
    role: createLocalizedText('화면 개발'),
    projects: [
        {
            title: createLocalizedText('문서 도구'),
            description: [createLocalizedText('편집기')],
            skills: ['React', 'Hono'],
            site: 'https://example.com/docs',
        },
        { title: createLocalizedText('예약 화면'), description: [], skills: [] },
    ],
}

export const HEADER_LABELS: SectionHeaderLabels = { title: '{title} 제목', remove: '{title} 구역 삭제' }

export const INTRODUCE_LABELS: IntroduceLabels = {
    firstName: '이름',
    lastName: '성',
    firstNameReading: '이름 읽기',
    lastNameReading: '성 읽기',
    jobTitle: '직함',
    birthday: '생년월일',
    location: '위치',
    email: '이메일',
    github: 'GitHub 주소',
    blog: '블로그 주소',
    line: '소개 {index}',
    addLine: '소개 추가',
    removeLine: '소개 {index} 삭제',
}

export const createCompanyLabels = (prefix: string): ResumeSectionLabels => ({
    name: `${prefix}회사 이름`,
    period: `${prefix}근무 기간`,
    location: `${prefix}근무지`,
    role: `${prefix}맡은 일`,
    remove: `${prefix}회사 삭제`,
    project: {
        title: `${prefix}프로젝트 {project} 이름`,
        site: `${prefix}프로젝트 {project} 주소`,
        add: `${prefix}프로젝트 추가`,
        remove: `${prefix}프로젝트 {project} 삭제`,
    },
    line: {
        text: `${prefix}프로젝트 {project} 설명 {line}`,
        add: `${prefix}프로젝트 {project} 설명 추가`,
        remove: `${prefix}프로젝트 {project} 설명 {line} 삭제`,
    },
    skill: {
        item: `${prefix}프로젝트 {project} 스킬 {index}`,
        add: `${prefix}프로젝트 {project} 스킬 추가`,
        remove: `${prefix}프로젝트 {project} 스킬 {index} 삭제`,
    },
})

export const BLOCK_LABELS = createCompanyLabels('')

export const COMPANY_LABELS = createCompanyLabels('{company}번 ')

export const SKILLS_LABELS: SkillsLabels = {
    header: HEADER_LABELS,
    group: { name: '그룹 {index} 이름', add: '그룹 추가', remove: '그룹 {index} 삭제' },
    skill: { item: '그룹 {group} 스킬 {index}', add: '그룹 {group} 스킬 추가', remove: '그룹 {group} 스킬 {index} 삭제' },
}

export const ADDITIONAL_LABELS: AdditionalExperienceLabels = {
    header: HEADER_LABELS,
    period: '{title} {index} 기간',
    description: '{title} {index} 내용',
    add: '{title} 추가',
    remove: '{title} {index} 삭제',
}
