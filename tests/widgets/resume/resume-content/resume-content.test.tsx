import { describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { localizedFrom } from '@entities/web-resume/localized-text'
import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import { createWebResume } from '@tests/support/create-web-resume'
import { editText } from '@tests/support/edit-text'
import { createLocalizedText, RESUME_COMPANY, RESUME_PROFILE } from '@tests/support/web-resume'
import { ResumeContent } from '@widgets/resume/resume-content/resume-content'

const GROUP = { name: createLocalizedText('화면'), items: ['React', 'Hono'] }
const EXPERIENCE = { period: createLocalizedText('2025'), description: createLocalizedText('발표') }

const renderEditor = (initial: WebResumeData) => {
    const latest = { resume: initial }

    const Editor: FC = () => {
        const [resume, setResume] = useState(initial)
        latest.resume = resume
        return <ResumeContent resume={resume} lang='ko' onChange={setResume} />
    }
    render(<Editor />)

    return latest
}

const getNames = () =>
    [...screen.getAllByRole('textbox'), ...screen.getAllByRole('button')].map((element) => element.getAttribute('aria-label') ?? '')

describe('ResumeContent', () => {
    test('구역을 정한 순서로 보이고 읽기 상태에는 편집 요소가 없다', () => {
        render(<ResumeContent resume={createWebResume()} lang='ko' />)

        expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual([
            '경력',
            '프로젝트',
            '기술',
            '기타',
            '수상',
        ])
        expect([...screen.queryAllByRole('textbox'), ...screen.queryAllByRole('button')]).toHaveLength(0)
    })

    test('증명사진은 요청한 때만 보인다', () => {
        const { rerender } = render(<ResumeContent resume={createWebResume({ profile: RESUME_PROFILE })} lang='ko' />)
        expect(screen.queryByRole('img')).toBeNull()

        rerender(<ResumeContent resume={createWebResume({ profile: RESUME_PROFILE })} lang='ko' hasProfilePicture />)
        expect(screen.getByRole('img', { name: `${RESUME_PROFILE.lastName} ${RESUME_PROFILE.firstName}` }).getAttribute('src')).toBe(
            '/profile-picture.png',
        )
    })

    test('고친 구역만 지금 언어로 바뀐다', () => {
        const initial = createWebResume()
        const latest = renderEditor(initial)

        editText('이메일', 'new@example.com')
        editText('경력 섹션 제목', '일')
        editText('개인 프로젝트 섹션 제목', '만든 것')
        editText('스킬 섹션 제목', '도구')
        editText('기타 섹션 제목', '그 밖')
        editText('회사 1 이름', '새 회사')
        editText('개인 작업 이름', '새 작업')
        editText('스킬 그룹 1 이름', '새 그룹')
        editText('기타 섹션 항목 1 내용', '새 발표')
        editText('추가 섹션 1 항목 1 내용', '새 대회')

        const { profile, labels, workExperiences, personalProjects, skillGroups, additionalExperiences, customSections } = initial
        expect(latest.resume).toEqual({
            ...initial,
            profile: { ...profile, email: 'new@example.com' },
            labels: {
                workExperience: { ...labels.workExperience, ko: '일' },
                projects: { ...labels.projects, ko: '만든 것' },
                skills: { ...labels.skills, ko: '도구' },
                etc: { ...labels.etc, ko: '그 밖' },
            },
            workExperiences: [{ ...workExperiences[0], name: { ...workExperiences[0].name, ko: '새 회사' } }],
            personalProjects: { ...personalProjects, name: { ...personalProjects.name, ko: '새 작업' } },
            skillGroups: [{ ...skillGroups[0], name: { ...skillGroups[0].name, ko: '새 그룹' } }],
            additionalExperiences: [{ ...additionalExperiences[0], description: { ...additionalExperiences[0].description, ko: '새 발표' } }],
            customSections: [
                {
                    ...customSections[0],
                    items: [{ ...customSections[0].items[0], description: { ...customSections[0].items[0].description, ko: '새 대회' } }],
                },
            ],
        })
    })

    test('섹션을 더하고 고른 섹션만 지운다', () => {
        const initial = createWebResume()
        const latest = renderEditor(initial)

        fireEvent.click(screen.getByRole('button', { name: '섹션 추가' }))
        expect(latest.resume.customSections).toEqual([...initial.customSections, { label: localizedFrom(''), items: [] }])

        editText('추가 섹션 2 제목', '자격')
        fireEvent.click(screen.getByRole('button', { name: '추가 섹션 1 삭제' }))
        expect(latest.resume.customSections).toEqual([{ label: { ...localizedFrom(''), ko: '자격' }, items: [] }])
        expect(screen.getByRole('textbox', { name: '추가 섹션 1 제목' }).textContent).toBe('자격')
    })

    test('추가 섹션의 제목을 고친 직후에 옮긴 초점과 칸이 그대로 남는다', () => {
        const latest = renderEditor(createWebResume())
        const title = screen.getByRole('textbox', { name: '추가 섹션 1 제목' })
        const period = screen.getByRole('textbox', { name: '추가 섹션 1 항목 1 기간' })

        act(() => {
            title.focus()
            title.textContent = '상'
            period.focus()
        })

        expect(latest.resume.customSections[0].label.ko).toBe('상')
        expect(screen.getByRole('textbox', { name: '추가 섹션 1 제목' }) === title).toBe(true)
        expect(document.activeElement === period).toBe(true)
    })

    test('제목이 빈 섹션과 같은 내용이 여러 번 나와도 칸과 버튼의 이름이 겹치지 않는다', () => {
        renderEditor(
            createWebResume({
                profile: RESUME_PROFILE,
                workExperiences: [RESUME_COMPANY, RESUME_COMPANY],
                personalProjects: RESUME_COMPANY,
                skillGroups: [GROUP, GROUP],
                additionalExperiences: [EXPERIENCE, EXPERIENCE],
                customSections: [],
            }),
        )
        fireEvent.click(screen.getByRole('button', { name: '섹션 추가' }))
        fireEvent.click(screen.getByRole('button', { name: '섹션 추가' }))
        for (const name of ['추가 섹션 1 항목 추가', '추가 섹션 2 항목 추가']) {
            fireEvent.click(screen.getByRole('button', { name }))
            fireEvent.click(screen.getByRole('button', { name }))
        }
        const names = getNames()

        expect(names).toContain('추가 섹션 2 항목 2 내용')
        expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([])
        expect(names.filter((name) => !name || name.includes('{'))).toEqual([])
    })
})
