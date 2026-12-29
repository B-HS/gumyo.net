import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import type { WebResumeProfile } from '@entities/web-resume/web-resume.type'
import { Introduce } from '@features/web-resume/introduce'
import { editText } from '@tests/support/edit-text'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'
import { INTRODUCE_LABELS, RESUME_PROFILE } from '@tests/support/web-resume'

const renderEditing = () => {
    const onProfileChange = mock<(profile: WebResumeProfile) => void>()
    render(<Introduce profile={RESUME_PROFILE} lang='en' labels={INTRODUCE_LABELS} edit={{ onProfileChange }} />)
    return onProfileChange
}

test('고른 언어로 그리고 메일과 주소는 새 탭으로 연다', () => {
    render(<Introduce profile={RESUME_PROFILE} lang='jp' labels={INTRODUCE_LABELS} />)

    expect(screen.getByText('개발자 jp').tagName).toBe('LI')
    expect(screen.getAllByRole('link').map((link) => ['href', 'target', 'rel'].map((name) => link.getAttribute(name)))).toEqual([
        ['mailto:haneul@example.com', '_blank', 'noopener noreferrer'],
        ['https://example.com/hn', '_blank', 'noopener noreferrer'],
        ['https://blog.example.com', '_blank', 'noopener noreferrer'],
    ])
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
})

test('비운 항목은 구분점까지 숨기고 편집할 때만 빈 칸으로 보인다', () => {
    const profile = { ...RESUME_PROFILE, location: { ko: '', en: '', jp: '' } }
    const { rerender } = render(<Introduce profile={profile} lang='ko' labels={INTRODUCE_LABELS} />)
    expect(screen.getByText('개발자').closest('ul')?.textContent).toBe('개발자•경력 6년')

    rerender(<Introduce profile={profile} lang='ko' labels={INTRODUCE_LABELS} edit={{ onProfileChange: () => {} }} />)
    expect(screen.getByRole('textbox', { name: '위치' }).textContent).toBe('')
})

test.each([
    ['성', { lastName: '값' }],
    ['이름 읽기', { firstNameReading: { ...RESUME_PROFILE.firstNameReading, en: '값' } }],
    ['직함', { jobTitle: { ...RESUME_PROFILE.jobTitle, en: '값' } }],
    ['위치', { location: { ...RESUME_PROFILE.location, en: '값' } }],
    ['생년월일', { birthday: { ...RESUME_PROFILE.birthday, en: '값' } }],
    ['이메일', { email: '값' }],
    ['GitHub 주소', { github: '값' }],
    ['블로그 주소', { blog: '값' }],
    ['소개 2', { introduce: [RESUME_PROFILE.introduce[0], { ...RESUME_PROFILE.introduce[1], en: '값' }] }],
] satisfies [string, Partial<WebResumeProfile>][])('%s 을 고치면 그 값의 지금 언어만 바뀐다', (name, change) => {
    const onProfileChange = renderEditing()
    editText(name, '값')

    expect(onProfileChange.mock.calls).toEqual([[{ ...RESUME_PROFILE, ...change }]])
})

const EditingSample: FC = () => {
    const [profile, setProfile] = useState(RESUME_PROFILE)

    return <Introduce profile={profile} lang='ko' labels={INTRODUCE_LABELS} edit={{ onProfileChange: setProfile }} />
}

test('키보드로 줄을 빼면 초점이 그 자리의 다음 줄에 남고, 마지막 줄이면 추가 버튼으로 간다', async () => {
    render(<EditingSample />)
    const removeLine = async (name: string) => {
        focusByKeyboard(screen.getByRole('button', { name }))
        await act(async () => fireEvent.click(screen.getByRole('button', { name })))
        return document.activeElement?.getAttribute('aria-label')
    }

    expect(await removeLine('소개 1 삭제')).toBe('소개 1 삭제')
    expect(await removeLine('소개 1 삭제')).toBe('소개 추가')
})

test('소개 줄을 더하고 뺀다', () => {
    const onProfileChange = renderEditing()
    fireEvent.click(screen.getByRole('button', { name: '소개 1 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '소개 추가' }))

    expect(onProfileChange.mock.calls.map(([{ introduce }]) => introduce)).toEqual([
        [RESUME_PROFILE.introduce[1]],
        [...RESUME_PROFILE.introduce, { ko: '', en: '', jp: '' }],
    ])
})
