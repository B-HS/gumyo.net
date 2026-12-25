import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LegalList } from '@features/legal-document/legal-list'

const ITEMS = [
    { id: 'mail', text: '메일 주소' },
    { id: 'name', text: '이름' },
]

test('소제목이 없으면 빈 제목을 만들지 않는다', () => {
    const { rerender } = render(<LegalList items={ITEMS} />)
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['메일 주소', '이름'])

    rerender(<LegalList title='수집 항목' headingTag='h4' items={ITEMS} />)
    expect(screen.getByRole('heading', { level: 4 }).textContent).toBe('수집 항목')
})
