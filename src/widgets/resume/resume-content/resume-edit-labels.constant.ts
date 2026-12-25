import type { AdditionalExperienceLabels } from '@features/web-resume/additional-experience'
import type { IntroduceLabels } from '@features/web-resume/introduce'
import type { ResumeSectionLabels } from '@features/web-resume/section'
import type { SectionHeaderLabels } from '@features/web-resume/section-header'
import type { SkillsLabels } from '@features/web-resume/skills'

const createHeaderLabels = (name: string): SectionHeaderLabels => ({ title: `${name} 제목`, remove: `${name} 삭제` })

const createBlockLabels = (name: string): ResumeSectionLabels => ({
    name: `${name} 이름`,
    period: `${name} 기간`,
    location: `${name} 장소`,
    role: `${name} 역할`,
    remove: `${name} 삭제`,
    project: {
        title: `${name} 프로젝트 {project} 이름`,
        site: `${name} 프로젝트 {project} 주소`,
        add: `${name} 프로젝트 추가`,
        remove: `${name} 프로젝트 {project} 삭제`,
    },
    line: {
        text: `${name} 프로젝트 {project} 설명 줄 {line}`,
        add: `${name} 프로젝트 {project} 설명 줄 추가`,
        remove: `${name} 프로젝트 {project} 설명 줄 {line} 삭제`,
    },
    skill: {
        item: `${name} 프로젝트 {project} 스킬 {index}`,
        add: `${name} 프로젝트 {project} 스킬 추가`,
        remove: `${name} 프로젝트 {project} 스킬 {index} 삭제`,
    },
})

const createAdditionalLabels = (name: string): AdditionalExperienceLabels => ({
    header: createHeaderLabels(name),
    period: `${name} 항목 {index} 기간`,
    description: `${name} 항목 {index} 내용`,
    add: `${name} 항목 추가`,
    remove: `${name} 항목 {index} 삭제`,
})

export const createCustomSectionLabels = (position: number) => createAdditionalLabels(`추가 섹션 ${position}`)

export const RESUME_EDIT_LABELS = {
    introduce: {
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
        line: '소개 줄 {index}',
        addLine: '소개 줄 추가',
        removeLine: '소개 줄 {index} 삭제',
    } satisfies IntroduceLabels,
    workExperience: { header: createHeaderLabels('경력 섹션'), company: createBlockLabels('회사 {company}'), addCompany: '회사 추가' },
    personalProjects: { header: createHeaderLabels('개인 프로젝트 섹션'), block: createBlockLabels('개인 작업') },
    skills: {
        header: createHeaderLabels('스킬 섹션'),
        group: { name: '스킬 그룹 {index} 이름', add: '스킬 그룹 추가', remove: '스킬 그룹 {index} 삭제' },
        skill: { item: '스킬 그룹 {group} 스킬 {index}', add: '스킬 그룹 {group} 스킬 추가', remove: '스킬 그룹 {group} 스킬 {index} 삭제' },
    } satisfies SkillsLabels,
    additionalExperience: createAdditionalLabels('기타 섹션'),
    addSection: '섹션 추가',
}
