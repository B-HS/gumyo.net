import { beforeEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'

const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { ListDateRange } = await import('@features/gumyo/list-toolbar/list-date-range.client')
const { ListSelect } = await import('@features/gumyo/list-toolbar/list-select.client')
const { ListToggleGroup } = await import('@features/gumyo/list-toolbar/list-toggle-group')
const { ListToolbar } = await import('@features/gumyo/list-toolbar/list-toolbar')

const PATHNAME = '/admin/users'
const ROLE_OPTIONS = [
    { value: 'admin', label: '관리자' },
    { value: 'user', label: '사용자' },
]

const getHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

beforeEach(() => push.mockClear())

test('검색은 다른 조건을 유지하고 1쪽으로 간다', () => {
    const query = { q: 'kim', banned: false, page: 3 }
    render(<ListToolbar pathname={PATHNAME} query={query} label='사용자 거르기' search={{ label: '이메일이나 이름', placeholder: '이메일' }} />)

    fireEvent.change(screen.getByRole('searchbox', { name: '이메일이나 이름' }), { target: { value: 'lee' } })
    fireEvent.submit(screen.getByRole('search'))

    expect(push.mock.calls[0]?.[0]).toBe('/admin/users?q=lee&banned=false')
})

test('켜진 조건을 하나씩 빼고 모두 초기화한다', () => {
    const query = { q: 'kim', from: '2026-12-01', to: '2026-12-25', sort: 'email', order: 'asc', page: 3 }
    render(
        <ListToolbar
            pathname={PATHNAME}
            query={query}
            label='사용자 거르기'
            search={{ label: '이메일이나 이름', placeholder: '이메일' }}
            conditions={[{ name: '기간', value: '2026.12.01 – 12.25', params: ['from', 'to'] }]}
        />,
    )

    expect(getHref('검색어 조건 빼기')).toBe('/admin/users?from=2026-12-01&to=2026-12-25&sort=email&order=asc')
    expect(getHref('기간 조건 빼기')).toBe('/admin/users?q=kim&sort=email&order=asc')
    expect(getHref('초기화')).toBe('/admin/users?sort=email&order=asc')
})

test('조건이 없으면 조건 줄을 그리지 않는다', () => {
    render(<ListToolbar pathname={PATHNAME} query={{ page: 1 }} label='사용자 거르기' />)

    expect(screen.queryByRole('link', { name: '초기화' })).toBeNull()
})

test('선택 칸은 고른 값을 주소에 넣고 전체는 뺀다', () => {
    render(<ListSelect pathname={PATHNAME} query={{ role: 'user', page: 2 }} label='역할' param='role' options={ROLE_OPTIONS} allLabel='전체 역할' />)
    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: '역할' })
    expect(select.selectedOptions[0]?.text).toBe('사용자')

    fireEvent.change(select, { target: { value: 'admin' } })
    fireEvent.change(select, { target: { value: select.options[0]?.value } })

    expect(push.mock.calls.map(([href]) => href)).toEqual(['/admin/users?role=admin', '/admin/users'])
})

test('나란한 칸은 지금 값을 알리고 참과 거짓도 고른다', () => {
    const options = [
        { value: 'true', label: '차단됨' },
        { value: 'false', label: '정상' },
    ]
    render(<ListToggleGroup pathname={PATHNAME} query={{ banned: false, page: 2 }} label='차단' param='banned' options={options} allLabel='전체' />)

    expect(screen.getByRole('link', { name: '정상' }).getAttribute('aria-current')).toBe('true')
    expect(getHref('차단됨')).toBe('/admin/users?banned=true')
    expect(getHref('전체')).toBe('/admin/users')
})

test('기간의 한쪽을 지운다', () => {
    render(<ListDateRange pathname={PATHNAME} query={{ from: '2026-12-01', to: '2026-12-25', page: 2 }} label='기간' />)

    fireEvent.click(screen.getByRole('button', { name: '기간 종료일 지우기' }))

    expect(push.mock.calls[0]?.[0]).toBe('/admin/users?from=2026-12-01')
})
