import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import type { WebResumeCompany } from '@entities/web-resume/web-resume.type'
import { ResumeSection } from '@features/web-resume/section'
import { editText } from '@tests/support/edit-text'
import { BLOCK_LABELS, RESUME_COMPANY } from '@tests/support/web-resume'

const renderEditing = (onRemove?: () => void) => {
    const onCompanyChange = mock<(company: WebResumeCompany) => void>()
    render(<ResumeSection company={RESUME_COMPANY} lang='ko' labels={BLOCK_LABELS} edit={{ onCompanyChange, onRemove }} />)
    return onCompanyChange
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const [firstProject, secondProject] = RESUME_COMPANY.projects

const EditingSample: FC = () => {
    const [company, setCompany] = useState(RESUME_COMPANY)

    return <ResumeSection company={company} lang='ko' labels={BLOCK_LABELS} edit={{ onCompanyChange: setCompany }} />
}

describe('ResumeSection', () => {
    test.each([
        ['ko', '문서 도구', '(새 탭에서 열림)'],
        ['en', '문서 도구 en', '(opens in a new tab)'],
        ['jp', '문서 도구 jp', '(新しいタブで開きます)'],
    ] as const)('%s 로 그린 프로젝트 링크는 새 탭 안내도 그 언어다', (lang, title, hint) => {
        render(<ResumeSection company={RESUME_COMPANY} lang={lang} labels={BLOCK_LABELS} />)
        const links = screen.getAllByRole('link')

        expect(links.map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('rel')])).toEqual([
            [`${title}${hint}`, 'https://example.com/docs', 'noopener noreferrer'],
        ])
    })

    test.each([
        ['보는 동안', undefined],
        ['편집하는 동안', { onCompanyChange: () => undefined }],
    ] as const)('%s 좁은 화면의 줄 배치는 인쇄에 걸리지 않는다', (_, edit) => {
        const { container } = render(<ResumeSection company={RESUME_COMPANY} lang='ko' labels={BLOCK_LABELS} edit={edit} />)
        const rows = [...container.querySelectorAll('li.list-disc > div')]
        const narrowClasses = [...container.querySelectorAll('*')]
            .flatMap(({ classList }) => [...classList])
            .filter((name) => name.includes('max-md:'))

        expect(rows).toHaveLength(2)
        rows.forEach((row) => {
            expect(row.classList.contains('not-print:max-md:inline-grid')).toBe(true)
            expect(row.firstElementChild?.classList.contains('not-print:max-md:justify-self-start')).toBe(true)
        })
        expect(narrowClasses.filter((name) => !name.startsWith('not-print:max-md:'))).toEqual([])
    })

    test('편집하는 동안 좁은 화면에서는 프로젝트 제목이 스킬과 폭을 나누지 않는다', () => {
        const { container, rerender } = render(<ResumeSection company={RESUME_COMPANY} lang='ko' labels={BLOCK_LABELS} />)
        const getColumns = () => [...(container.querySelector('li.list-disc > div')?.classList ?? [])].filter((name) => name.includes('grid-cols'))
        expect(getColumns()).toEqual(['not-print:max-md:grid-cols-[minmax(min-content,1fr)_auto]'])

        rerender(<ResumeSection company={RESUME_COMPANY} lang='ko' labels={BLOCK_LABELS} edit={{ onCompanyChange: () => undefined }} />)
        expect(getColumns()).toEqual(['not-print:max-md:grid-cols-1'])
    })

    test('편집하는 동안에는 링크 대신 주소를 고치고, 비우면 주소를 없앤다', () => {
        const onCompanyChange = renderEditing()
        expect(screen.queryAllByRole('link')).toHaveLength(0)

        editText('프로젝트 1 주소', '')
        editText('프로젝트 2 주소', 'https://example.com/booking')
        expect(onCompanyChange.mock.calls.map(([{ projects }]) => projects.map(({ site }) => site))).toEqual([
            [undefined, undefined],
            ['https://example.com/docs', 'https://example.com/booking'],
        ])
    })

    test('고친 자리의 지금 언어만 바뀐다', () => {
        const onCompanyChange = renderEditing()
        editText('맡은 일', '설계')
        editText('프로젝트 1 설명 1', '새 편집기')

        expect(onCompanyChange.mock.calls).toEqual([
            [{ ...RESUME_COMPANY, role: { ...RESUME_COMPANY.role, ko: '설계' } }],
            [
                {
                    ...RESUME_COMPANY,
                    projects: [{ ...firstProject, description: [{ ...firstProject.description[0], ko: '새 편집기' }] }, secondProject],
                },
            ],
        ])
    })

    test('프로젝트와 설명 줄과 스킬을 더하고 뺀다', () => {
        const onCompanyChange = renderEditing()
        press('프로젝트 1 삭제')
        press('프로젝트 추가')
        press('프로젝트 2 설명 추가')
        press('프로젝트 1 설명 1 삭제')
        press('프로젝트 1 스킬 1 삭제')

        const empty = { ko: '', en: '', jp: '' }
        expect(onCompanyChange.mock.calls.map(([{ projects }]) => projects)).toEqual([
            [secondProject],
            [firstProject, secondProject, { title: empty, description: [empty], skills: [] }],
            [firstProject, { ...secondProject, description: [empty] }],
            [{ ...firstProject, description: [] }, secondProject],
            [{ ...firstProject, skills: ['Hono'] }, secondProject],
        ])
    })

    test('회사 삭제는 뺄 수 있는 곳에만 있다', () => {
        renderEditing()
        expect(screen.queryAllByRole('button', { name: '회사 삭제' })).toHaveLength(0)
    })

    test('값을 고쳐도 같은 회사의 다른 칸이 다시 만들어지지 않아 초점이 남는다', () => {
        render(<EditingSample />)
        const role = screen.getByRole('textbox', { name: '맡은 일' })
        const skillButton = screen.getByRole('button', { name: '프로젝트 1 스킬 1 삭제' })
        editText('회사 이름', '바다상점')
        editText('프로젝트 1 이름', '새 도구')
        editText('프로젝트 1 스킬 1', 'Vue')

        expect([role.isConnected, skillButton.isConnected, screen.getByRole('textbox', { name: '회사 이름' }).textContent]).toEqual([
            true,
            true,
            '바다상점',
        ])
    })

    test('앞의 항목을 빼면 남은 글자가 앞당겨진다', () => {
        render(<EditingSample />)
        editText('프로젝트 1 스킬 1', 'Vue')
        press('프로젝트 1 스킬 1 삭제')

        expect(screen.getByRole('textbox', { name: '프로젝트 1 스킬 1' }).textContent).toBe('Hono')
        expect(screen.queryAllByRole('textbox', { name: '프로젝트 1 스킬 2' })).toHaveLength(0)
    })
})
