import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { LogProfileIdentity } from '@widgets/blog/log/log-profile-identity'

test('가나가 있는 소개에만 일본어를 표시한다', () => {
    render(<LogProfileIdentity name='이름' bio='テッテレー' />)
    render(<LogProfileIdentity name='이름' bio='소개' />)

    expect(screen.getByText('テッテレー').getAttribute('lang')).toBe('ja')
    expect(screen.getByText('소개').hasAttribute('lang')).toBe(false)
})

test('소개가 비면 문단을 만들지 않는다', () => {
    const { container } = render(<LogProfileIdentity name='이름' bio='' />)

    expect(container.querySelector('p')).toBeNull()
})
