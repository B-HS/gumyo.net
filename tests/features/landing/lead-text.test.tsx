import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LeadText } from '@features/landing/lead-text'

test('첫 문장은 제목 요소가 아니고 더한 문단이 설명 뒤에 온다', () => {
    const { container } = render(
        <LeadText title='첫 문장' description='설명'>
            <p>수정일</p>
        </LeadText>,
    )

    expect(screen.queryByRole('heading')).toBeNull()
    expect([...container.querySelectorAll('p')].map((element) => element.textContent)).toEqual(['첫 문장', '설명', '수정일'])
})

test('제목이 없으면 설명 문단 하나만 그린다', () => {
    const { container } = render(<LeadText description='설명' />)

    expect([...container.querySelectorAll('p')].map((element) => element.textContent)).toEqual(['설명'])
})
