import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { RegisteredTableDetail } = await import('@widgets/rbms/table/registered-table-detail')
const { RegisteredTableList } = await import('@widgets/rbms/table/registered-table-list')

const { list, detail } = ko.browse.table
const TABLE = { id: 'my table', name: '내 표', url: null, folders: [], courses: [], extra: {} }
const CHART = { md5: 'a'.repeat(32), sha256: 'b'.repeat(64) }

const openList = (respond: () => Response) => {
    stubHub(respond)
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(<RegisteredTableList />, { wrapper: Wrapper })
}

afterEach(() => {
    mock.restore()
})

test('등록한 표를 상세로 잇는다', async () => {
    openList(() => Response.json([{ ...TABLE, folders: [{ name: '1', charts: [CHART] }] }]))

    const link = await screen.findByRole('link', { name: '내 표' })
    expect(link.getAttribute('href')).toBe('/tables/my%20table')
    expect(link.querySelector('[data-slot=link-pending]')).toBeTruthy()
    expect(screen.getByText('차트 1 · 폴더 1 · 코스 0')).toBeTruthy()
})

test('표가 없는 것과 읽지 못한 것을 다르게 보인다', async () => {
    openList(() => Response.json([]))
    expect(await screen.findByText(list.empty)).toBeTruthy()
})

test('읽지 못하면 빈 목록이 아니라 다시 시도를 보인다', async () => {
    openList(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))

    expect(await screen.findByText(list.loadError)).toBeTruthy()
    expect(screen.queryByText(list.empty) === null).toBe(true)
})

test('폴더의 차트를 차트 화면으로 잇고 빈 폴더는 비었다고 말한다', () => {
    const folders = [
        { name: 'LEVEL 1', charts: [CHART] },
        { name: 'LEVEL 2', charts: [] },
    ]
    render(<RegisteredTableDetail table={{ ...TABLE, folders }} />)

    expect(screen.getByRole('table', { name: 'LEVEL 1 폴더의 차트' })).toBeTruthy()
    expect(screen.getByRole('link').getAttribute('href')).toBe(`/charts/${CHART.sha256}`)
    expect(screen.getByText(detail.emptyFolder)).toBeTruthy()
})
