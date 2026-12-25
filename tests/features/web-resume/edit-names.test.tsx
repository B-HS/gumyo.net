import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { AdditionalExperience } from '@features/web-resume/additional-experience'
import { PersonalProjects } from '@features/web-resume/personal-projects'
import { Skills } from '@features/web-resume/skills'
import { WorkExperience } from '@features/web-resume/work-experience'
import {
    ADDITIONAL_LABELS,
    COMPANY_LABELS,
    createCompanyLabels,
    createLocalizedText,
    HEADER_LABELS,
    RESUME_COMPANY,
    SKILLS_LABELS,
} from '@tests/support/web-resume'

const GROUP = { name: createLocalizedText('화면'), items: ['React', 'Hono'] }
const EXPERIENCE = { period: createLocalizedText('2025.10'), description: createLocalizedText('발표') }

const ignore = () => undefined

test('같은 내용이 여러 번 나와도 고치는 칸과 버튼의 이름이 겹치지 않는다', () => {
    render(
        <>
            <WorkExperience
                label='경력'
                companies={[RESUME_COMPANY, RESUME_COMPANY]}
                lang='ko'
                labels={{ header: HEADER_LABELS, company: COMPANY_LABELS, addCompany: '회사 추가' }}
                edit={{ onLabelChange: ignore, onCompaniesChange: ignore }}
            />
            <PersonalProjects
                label='개인 프로젝트'
                block={RESUME_COMPANY}
                lang='ko'
                labels={{ header: HEADER_LABELS, block: createCompanyLabels('개인 ') }}
                edit={{ onLabelChange: ignore, onBlockChange: ignore }}
            />
            <Skills label='기술' groups={[GROUP, GROUP]} lang='ko' labels={SKILLS_LABELS} edit={{ onLabelChange: ignore, onGroupsChange: ignore }} />
            {['그 밖의 경험', '수상'].map((label) => (
                <AdditionalExperience
                    key={label}
                    label={label}
                    items={[EXPERIENCE, EXPERIENCE]}
                    lang='ko'
                    labels={ADDITIONAL_LABELS}
                    edit={{ onLabelChange: ignore, onItemsChange: ignore, onRemoveSection: ignore }}
                />
            ))}
        </>,
    )
    const names = [...screen.getAllByRole('textbox'), ...screen.getAllByRole('button')].map((element) => element.getAttribute('aria-label') ?? '')

    expect(names.length).toBeGreaterThan(0)
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([])
    expect(names.filter((name) => !name || name.includes('{'))).toEqual([])
})
