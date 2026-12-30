import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { metadata } from '@app/sites/gumyo/policy/page'
import { Policy } from '@widgets/gumyo/policy/policy'

const SECTION_COUNT = { privacy: 11, terms: 8 }

test('h1 하나 아래에 두 문서와 절을 차례로 그린다', () => {
    render(<Policy />)

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['개인정보처리방침과 이용약관'])
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['개인정보처리방침', '서비스 이용약관'])
    expect(screen.getAllByRole('heading', { level: 3 }).map(({ id }) => id)).toEqual(
        Object.entries(SECTION_COUNT).flatMap(([id, length]) => Array.from({ length }, (_, index) => `${id}-${index + 1}`)),
    )
    for (const date of ['2026-12-30', '2026-12-28']) expect(screen.getByText(date)).toBeDefined()
    expect(screen.getAllByRole('listitem')).toHaveLength(21)
})

test('검색에서 막지 않는다', () => {
    expect(metadata).toMatchObject({ title: '개인정보처리방침과 서비스 이용약관' })
    expect(metadata).not.toHaveProperty('robots')
})
