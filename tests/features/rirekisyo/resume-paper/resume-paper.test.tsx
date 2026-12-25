import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { createJapaneseResumeContent } from '@tests/support/create-japanese-resume'

mock.module('@shared/rirekisyo/ui/paper-font', () => ({ paperFont: { variable: 'paper-font' } }))

const { ResumePaper } = await import('@features/rirekisyo/resume-paper/resume-paper')

const TODAY = new Date(2026, 3, 1)

type Content = ReturnType<typeof createJapaneseResumeContent>

const renderPaper = (changes: Partial<Content> = {}) =>
    render(<ResumePaper content={{ ...createJapaneseResumeContent(), ...changes }} today={TODAY} />)
const getRowsAfter = (heading: string) => screen.getByRole('columnheader', { name: heading }).closest('table')?.querySelectorAll('tbody tr').length

test('생년월일을 서기로 적고 나이를 오늘로 센다', () => {
    renderPaper({ age: '1' })
    expect(screen.getByText('1994年 4月 2日生（満 31 歳）')).toBeTruthy()
})

test('연호를 읽지 못하면 저장된 연도와 나이를 쓴다', () => {
    renderPaper({ birthday_year: '1867', age: '159' })
    expect(screen.getByText('1867年 4月 2日生（満 159 歳）')).toBeTruthy()
})

test('비어 있는 칸은 정해진 글자로 채운다', () => {
    renderPaper({ birthday_year: '' })

    expect(screen.queryByText(/日生/)).toBeNull()
    expect(screen.queryByText(/日現在/)).toBeNull()
    expect(screen.getByText('通勤時間').nextElementSibling?.textContent).toBe('-')
    expect(screen.getAllByText('無')).toHaveLength(3)
    expect(screen.getByText('縦4cm×横3cm')).toBeTruthy()
    expect(getRowsAfter('免許・資格')).toBe(5)
})

test('통근 시간과 가족 칸을 단위와 함께 적는다', () => {
    renderPaper({ commuting_hours: '1', commuting_minutes: '30', dependents: '2', marital_status: '有' })

    expect(screen.getByText('約1時間30分')).toBeTruthy()
    expect(screen.getByText('2人')).toBeTruthy()
    expect(screen.getByText('有')).toBeTruthy()
})

test('사진은 그림 data 주소일 때만 그린다', () => {
    const { unmount } = renderPaper({ photo: 'https://example.com/photo.png' })
    expect(screen.queryByRole('img')).toBeNull()
    unmount()

    renderPaper({ photo: 'data:image/png;base64,AAAA' })
    expect(screen.getByRole('img', { name: '見本 花子の証明写真' })).toBeTruthy()
})

test('글자로 저장된 줄바꿈을 줄바꿈으로 바꾸고 자격은 다섯 줄이 넘어도 모두 그린다', () => {
    const line = { year: '令和7', month: '3', content: '見本検定' }
    renderPaper({ self_promotion: '一行目\\n二行目', qualifications: Array.from({ length: 7 }, () => line) })

    expect(screen.getByText(/一行目/).textContent).toBe('一行目\n二行目')
    expect(getRowsAfter('免許・資格')).toBe(7)
})
