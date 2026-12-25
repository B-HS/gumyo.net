import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { SettingsSection } from '@features/mail/settings-section/settings-section'

test('제목으로 구역의 이름을 짓고 오른쪽 내용과 본문을 그린다', () => {
    const { getByRole, getByText } = render(
        <SettingsSection title='Preferences' trailing={<span>3 items</span>} className='lg:col-span-2'>
            <p>Body</p>
        </SettingsSection>,
    )

    const section = getByRole('region', { name: 'Preferences' })
    expect(getByRole('heading', { level: 2, name: 'Preferences' })).toBeDefined()
    expect(section.className).toContain('lg:col-span-2')
    expect(section.textContent).toContain('3 items')
    expect(getByText('Body').closest('section')).toBe(section)
})
