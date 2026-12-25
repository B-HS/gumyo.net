import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LegalDocument } from '@features/legal-document/legal-document'

describe('LegalDocument', () => {
    test('문서의 이름은 하나뿐인 h1 이다', () => {
        render(
            <LegalDocument title='이용약관' titleId='terms' dateLabel='시행일' date='2026년 9월 12일' dateTime='2026-09-12'>
                <p>본문</p>
            </LegalDocument>,
        )

        expect(screen.getByRole('article', { name: '이용약관' }).contains(screen.getByText('본문'))).toBe(true)
        expect(screen.getAllByRole('heading', { level: 1 }).map(({ id }) => id)).toEqual(['terms'])
    })

    test('한 화면에 문서가 둘이면 제목을 h2 로 내린다', () => {
        render(
            <LegalDocument title='방침' titleId='privacy' headingTag='h2' dateLabel='최종 업데이트' date='2026.03.10' dateTime='2026-03-10'>
                <p>본문</p>
            </LegalDocument>,
        )

        expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('방침')
    })

    test.each([
        ['2026.03.10', true],
        ['2026-03-10', true],
        ['2026년 9월 12일', false],
        ['September 12, 2026', false],
    ])('%s 의 고정폭 글꼴 여부는 %p 이고 기계가 읽는 날짜를 함께 준다', (date, isMono) => {
        render(
            <LegalDocument title='방침' titleId='privacy' dateLabel='시행일' date={date} dateTime='2026-09-12'>
                <p>본문</p>
            </LegalDocument>,
        )
        const time = screen.getByText(date)

        expect(time.getAttribute('datetime')).toBe('2026-09-12')
        expect(time.classList.contains('font-mono')).toBe(isMono)
    })
})
