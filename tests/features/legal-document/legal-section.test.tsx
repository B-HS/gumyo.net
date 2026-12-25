import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LegalSection } from '@features/legal-document/legal-section'

test('절의 이름은 넘긴 id 를 가진 제목이다', () => {
    render(
        <LegalSection id='privacy-scope' title='적용 대상'>
            <p>본문</p>
        </LegalSection>,
    )

    expect(screen.getByRole('region', { name: '적용 대상' }).getAttribute('aria-labelledby')).toBe('privacy-scope')
    expect(screen.getByRole('heading', { level: 2 }).id).toBe('privacy-scope')
})
