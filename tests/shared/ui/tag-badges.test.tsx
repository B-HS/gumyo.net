import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { TagBadges } from '@shared/ui/tag-badges'

describe('TagBadges', () => {
    test('이름이 있는 목록이고 주소가 있는 태그만 링크다', () => {
        const { getByRole, getAllByRole } = render(
            <TagBadges
                label='태그'
                tags={[
                    { id: '1', label: 'react', href: '/tag/react' },
                    { id: '2', label: 'latency' },
                ]}
            />,
        )

        expect(getByRole('list', { name: '태그' }).tagName).toBe('UL')
        expect(getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['#react', '#latency'])
        expect(getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/tag/react'])
    })

    test('개수는 태그와 띄어 읽힌다', () => {
        const { getByRole } = render(<TagBadges label='태그' tags={[{ id: '1', label: 'react', href: '/tag/react', count: 0 }]} />)

        expect(getByRole('link', { name: '#react 0' })).toBeDefined()
    })
})
