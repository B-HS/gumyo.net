import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createTableEntry, createTableSnapshot } from '@tests/support/rbms/table-fixture'
import { stubHub } from '@tests/support/stub-hub'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { TableSnapshotListItem } = await import('@widgets/rbms/table/table-snapshot-list-item')

const { snapshotCard } = ko.pages.table
const { table } = createTableSnapshot([{ level: '1', entries: [createTableEntry('a1', '1', 'Zeta')] }])

const open = (respondSession: () => Response) => {
    stubHub(respondSession)
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(<TableSnapshotListItem table={table} tableUrl='https://bms.example/tables/insane1' />, { wrapper: Wrapper })
}

afterEach(() => {
    mock.restore()
})

test('세션을 읽지 못한 것을 비로그인으로 보이지 않는다', async () => {
    open(() => Response.json({}, { status: 503 }))

    expect(await screen.findByText(snapshotCard.recordsFailed)).toBeTruthy()
    expect(screen.queryByText(snapshotCard.signInPrompt) === null).toBe(true)
})

test('비로그인이면 로그인을 권하고, 링크는 여는 동안을 알린다', async () => {
    open(() => Response.json(null))

    expect(await screen.findByText(snapshotCard.signInPrompt)).toBeTruthy()
    expect(screen.getByRole('link', { name: table.name }).querySelector('[data-slot=link-pending]')).toBeTruthy()
})
