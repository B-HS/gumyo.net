import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import type { WebResumeCompany } from '@entities/web-resume/web-resume.type'
import { PersonalProjects } from '@features/web-resume/personal-projects'
import { WorkExperience } from '@features/web-resume/work-experience'
import { editText } from '@tests/support/edit-text'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'
import { BLOCK_LABELS, COMPANY_LABELS, HEADER_LABELS, RESUME_COMPANY } from '@tests/support/web-resume'

const OTHER_COMPANY = { ...RESUME_COMPANY, projects: [] }
const EMPTY = { ko: '', en: '', jp: '' }

const EditingSample: FC = () => {
    const [companies, setCompanies] = useState([RESUME_COMPANY, RESUME_COMPANY])

    return (
        <WorkExperience
            label='경력'
            companies={companies}
            lang='ko'
            labels={{ header: HEADER_LABELS, company: COMPANY_LABELS, addCompany: '회사 추가' }}
            edit={{ onLabelChange: () => undefined, onCompaniesChange: setCompanies }}
        />
    )
}

test('키보드로 마지막 회사나 프로젝트를 빼면 초점이 그 목록의 추가 버튼으로 간다', async () => {
    render(<EditingSample />)
    const remove = async (name: string) => {
        focusByKeyboard(screen.getByRole('button', { name }))
        await act(async () => fireEvent.click(screen.getByRole('button', { name })))
        return document.activeElement?.getAttribute('aria-label')
    }

    expect(await remove('1번 프로젝트 2 삭제')).toBe('1번 프로젝트 추가')
    expect(await remove('2번 회사 삭제')).toBe('회사 추가')
})

test('회사를 더하고 빼고 구역 제목을 고친다', () => {
    const onCompaniesChange = mock<(companies: WebResumeCompany[]) => void>()
    const onLabelChange = mock()
    render(
        <WorkExperience
            label='경력'
            companies={[RESUME_COMPANY, OTHER_COMPANY]}
            lang='ko'
            labels={{ header: HEADER_LABELS, company: COMPANY_LABELS, addCompany: '회사 추가' }}
            edit={{ onLabelChange, onCompaniesChange }}
        />,
    )

    fireEvent.click(screen.getByRole('button', { name: '1번 회사 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '회사 추가' }))
    editText('경력 제목', '일한 곳')

    expect(onCompaniesChange.mock.calls).toEqual([
        [[OTHER_COMPANY]],
        [[RESUME_COMPANY, OTHER_COMPANY, { name: EMPTY, period: EMPTY, location: EMPTY, role: EMPTY, projects: [] }]],
    ])
    expect(onLabelChange.mock.calls).toEqual([['일한 곳']])
})

test('구역은 보이는 제목을 이름으로 쓰고, 개인 프로젝트에는 회사 삭제가 없다', () => {
    const edit = { onLabelChange: () => undefined, onBlockChange: () => undefined }
    const props = { label: '개인 프로젝트', block: RESUME_COMPANY, lang: 'ko', labels: { header: HEADER_LABELS, block: BLOCK_LABELS } } as const
    const { rerender } = render(<PersonalProjects {...props} />)
    expect(screen.getAllByRole('region', { name: '개인 프로젝트' })).toHaveLength(1)

    rerender(<PersonalProjects {...props} edit={edit} />)
    expect(screen.queryAllByRole('button', { name: '회사 삭제' })).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: '프로젝트 추가' })).toHaveLength(1)
})
