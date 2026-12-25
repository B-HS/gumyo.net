import { describe, expect, spyOn, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PageBarTrail } from '@shared/ui/page-bar-trail'

const ITEMS = [{ label: '글', href: '/article' }, { label: '개발', href: '/article?category=2' }, { label: '지금 글' }]

describe('PageBarTrail', () => {
    test('이름이 있는 위치 표시이고 주소가 없는 항목은 지금 화면이다', () => {
        render(<PageBarTrail label='위치' items={ITEMS} linkComponent='a' />)

        expect(screen.getByRole('navigation', { name: '위치' })).toBeDefined()
        expect(screen.getByRole('link', { name: '개발' }).getAttribute('href')).toBe('/article?category=2')
        expect(screen.getByText('지금 글').getAttribute('aria-current')).toBe('page')
        expect(screen.getByText('지금 글').hasAttribute('href')).toBe(false)
    })

    test('이름이 같고 주소가 다른 항목을 함께 그린다', () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        render(<PageBarTrail label='위치' items={[ITEMS[0], { label: '글', href: '/article?category=3' }]} linkComponent='a' />)
        const errorCount = consoleError.mock.calls.length
        consoleError.mockRestore()

        expect(screen.getAllByRole('link', { name: '글' }).map((link) => link.getAttribute('href'))).toEqual(['/article', '/article?category=3'])
        expect(errorCount).toBe(0)
    })
})
