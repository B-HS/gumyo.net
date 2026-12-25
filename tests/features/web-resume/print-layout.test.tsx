import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { AdditionalExperience } from '@features/web-resume/additional-experience'
import { PersonalProjects } from '@features/web-resume/personal-projects'
import { Skills } from '@features/web-resume/skills'
import { WorkExperience } from '@features/web-resume/work-experience'
import { ADDITIONAL_LABELS, BLOCK_LABELS, COMPANY_LABELS, HEADER_LABELS, RESUME_COMPANY, SKILLS_LABELS } from '@tests/support/web-resume'

test('네 구역은 인쇄할 때 쪽을 나누는 단위가 되지 않는다', () => {
    render(
        <>
            <WorkExperience
                label='경력'
                companies={[RESUME_COMPANY]}
                lang='ko'
                labels={{ header: HEADER_LABELS, company: COMPANY_LABELS, addCompany: '회사 추가' }}
            />
            <PersonalProjects label='개인 프로젝트' block={RESUME_COMPANY} lang='ko' labels={{ header: HEADER_LABELS, block: BLOCK_LABELS }} />
            <Skills label='기술' groups={[]} lang='ko' labels={SKILLS_LABELS} />
            <AdditionalExperience label='기타' items={[]} lang='ko' labels={ADDITIONAL_LABELS} />
        </>,
    )

    const names = ['경력', '개인 프로젝트', '기술', '기타']
    expect(names.map((name) => screen.getByRole('region', { name }).classList.contains('print:contents'))).toEqual([true, true, true, true])
})
