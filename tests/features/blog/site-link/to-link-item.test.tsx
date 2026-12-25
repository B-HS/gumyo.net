import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { toLinkItem } from '@features/blog/site-link/to-link-item'

const LINK = { id: 1, slug: 'github', label: 'GitHub', href: 'https://github.com/B-HS', icon: 'github', sortOrder: 0 } as const

test('웹 주소는 새 창으로 열고 아이콘은 읽지 않는다', () => {
    const { icon, ...item } = toLinkItem(LINK)

    expect(item).toEqual({ id: 'github', label: 'GitHub', href: LINK.href, isExternal: true })
    expect(render(icon).container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
})

test('메일 주소는 새 창으로 열지 않는다', () => {
    expect(toLinkItem({ ...LINK, href: 'mailto:a@example.test', icon: 'mail' }).isExternal).toBe(false)
})
