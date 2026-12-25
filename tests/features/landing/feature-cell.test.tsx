import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { FeatureCell } from '@features/landing/feature-cell'

test('표식은 보조 기술에 읽히지 않는다', () => {
    render(<FeatureCell marker='01' title='사진 올리기' description='설명' />)

    expect(screen.getByText('01').getAttribute('aria-hidden')).toBe('true')
})

test('제목 단계를 바꿀 수 있고 설명이 없으면 빈 문단을 만들지 않는다', () => {
    const { container } = render(<FeatureCell title='인증' headingTag='h2' />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('인증')
    expect(container.querySelector('p')).toBeNull()
})
