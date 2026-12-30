import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { ResourceTable, type ResourceTableProps } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useRowSelection } from '@features/gumyo/resource-table/use-row-selection'

type User = { id: string; email: string; bytes: number }

const PATHNAME = '/admin/users'
const USERS: readonly User[] = [
    { id: 'u1', email: 'a@example.test', bytes: 1 },
    { id: 'u2', email: 'b@example.test', bytes: 2 },
]
const COLUMNS: readonly ResourceTableColumn<User>[] = [
    { key: 'email', label: '이메일', sortKey: 'email', render: ({ email }) => email },
    { key: 'bytes', label: '용량', sortKey: 'usage', firstOrder: 'desc', align: 'end', render: ({ bytes }) => bytes },
    { key: 'note', label: '메모', render: () => '없음' },
]

const renderTable = (props: Partial<ResourceTableProps<User>>) =>
    render(
        <ResourceTable
            pathname={PATHNAME}
            query={{ page: 1 }}
            label='사용자 목록'
            columns={COLUMNS}
            rows={USERS}
            getRowId={({ id }) => id}
            getRowName={({ email }) => email}
            empty={{ title: '사용자가 없습니다' }}
            onRetry={() => {}}
            {...props}
        />,
    )

const getHead = (name: string) => screen.getByRole('columnheader', { name })

test('정렬 링크는 방향을 뒤집고 다른 열은 처음 방향으로 시작한다', () => {
    renderTable({ query: { q: 'kim', sort: 'email', order: 'asc', page: 3 } })

    expect(getHead('이메일').getAttribute('aria-sort')).toBe('ascending')
    expect(within(getHead('이메일')).getByRole('link').getAttribute('href')).toBe('/admin/users?q=kim&sort=email&order=desc')
    expect(getHead('용량').getAttribute('aria-sort')).toBe('none')
    expect(within(getHead('용량')).getByRole('link').getAttribute('href')).toBe('/admin/users?q=kim&sort=usage&order=desc')
    expect(within(getHead('메모')).queryByRole('link')).toBeNull()
})

test('주소에 정렬이 없으면 처음 정렬을 알린다', () => {
    renderTable({ defaultSort: { key: 'usage', order: 'desc' } })

    expect(getHead('용량').getAttribute('aria-sort')).toBe('descending')
})

test('불러오는 중에는 뼈대를 그린다', () => {
    const { container } = renderTable({ rows: undefined, skeletonRowCount: 4 })

    expect(screen.getByRole('table', { name: '사용자 목록 불러오는 중' }).getAttribute('aria-busy')).toBe('true')
    expect(container.querySelectorAll('tbody tr')).toHaveLength(4)
})

test('불러오지 못하면 다시 시도한다', async () => {
    const handleRetry = mock()
    renderTable({ rows: undefined, hasFailed: true, onRetry: handleRetry })

    expect(screen.getByRole('alert').textContent).toContain('목록을 불러오지 못했습니다')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
    expect(handleRetry).toHaveBeenCalledTimes(1)
})

test('받은 행이 있으면 다시 읽기가 실패해도 남긴다', () => {
    renderTable({ hasFailed: true })

    expect(screen.getByText('a@example.test')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
})

test('빈 목록과 조건에 맞는 것이 없는 목록을 나눈다', () => {
    const { unmount } = renderTable({ rows: [] })
    expect(screen.getByText('사용자가 없습니다')).toBeTruthy()
    unmount()

    renderTable({ rows: [], query: { q: 'kim', page: 1 } })
    expect(screen.getByText('조건에 맞는 항목이 없습니다')).toBeTruthy()
    expect(screen.getByRole('link', { name: '조건 초기화' }).getAttribute('href')).toBe(PATHNAME)
})

test('행의 빠른 보기를 연다', () => {
    const handleQuickView = mock()
    renderTable({ onQuickView: handleQuickView })

    fireEvent.click(screen.getByRole('button', { name: 'b@example.test 빠른 보기' }))
    expect(handleQuickView.mock.calls).toEqual([[USERS[1]]])
})

test('고른 행 가운데 목록에서 빠진 것은 선택에서도 빠진다', () => {
    const SelectableTable: FC<{ rows: readonly User[] }> = ({ rows }) => {
        const selection = useRowSelection(rows.map(({ id }) => id))
        return (
            <>
                <output>{selection.selectedIds.join()}</output>
                <ResourceTable
                    pathname={PATHNAME}
                    query={{ page: 1 }}
                    label='사용자 목록'
                    columns={COLUMNS}
                    rows={rows}
                    getRowId={({ id }) => id}
                    getRowName={({ email }) => email}
                    empty={{ title: '사용자가 없습니다' }}
                    onRetry={() => {}}
                    selection={selection}
                />
            </>
        )
    }
    const { rerender } = render(<SelectableTable rows={USERS} />)
    const getState = (name: string) => screen.getByRole('checkbox', { name }).getAttribute('aria-checked')

    fireEvent.click(screen.getByRole('checkbox', { name: 'a@example.test 고르기' }))
    expect(getState('이 페이지의 모든 항목 고르기')).toBe('mixed')
    fireEvent.click(screen.getByRole('checkbox', { name: '이 페이지의 모든 항목 고르기' }))
    expect(screen.getByRole('status').textContent).toBe('u1,u2')

    rerender(<SelectableTable rows={USERS.slice(1)} />)
    expect(screen.getByRole('status').textContent).toBe('u2')
})
