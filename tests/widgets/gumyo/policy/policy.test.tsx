import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { metadata } from '@app/sites/gumyo/policy/page'
import { Policy } from '@widgets/gumyo/policy/policy'

const SECTION_COUNT = 7

test('h1 하나 아래에 두 문서와 절 일곱 개씩을 그린다', () => {
    render(<Policy />)

    expect(screen.getAllByRole('heading', { level: 1 }).map(({ textContent }) => textContent)).toEqual(['개인정보처리방침과 이용약관'])
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['개인정보처리방침', '서비스 이용약관'])
    expect(screen.getAllByRole('heading', { level: 3 }).map(({ id }) => id)).toEqual(
        ['privacy', 'terms'].flatMap((id) => Array.from({ length: SECTION_COUNT }, (_, index) => `${id}-${index + 1}`)),
    )
    expect(screen.getAllByText('2026-03-10')).toHaveLength(2)
    expect(screen.getAllByRole('listitem')).toHaveLength(9)
})

test('검색에서 막지 않는다', () => {
    expect(metadata).toMatchObject({ title: '개인정보처리방침과 서비스 이용약관' })
    expect(metadata).not.toHaveProperty('robots')
})
