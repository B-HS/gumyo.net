import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { BrandLink } from '@shared/ui/brand-link'

test('짧은 이름을 함께 그려도 접근성 이름은 원래 표기 그대로다', () => {
    render(<BrandLink name='Photo Scanner & Cropper' shortName='Photo Scanner' />)

    expect(screen.getByRole('link', { name: 'Photo Scanner & Cropper' }).getAttribute('href')).toBe('/')
})
