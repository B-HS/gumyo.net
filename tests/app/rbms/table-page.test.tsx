import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { getQueryClient } from '@shared/query/query-client'
import ko from '@shared/rbms/messages/ko.json'
import { setUpFakeHub } from '@tests/support/fake-hub'
import { mockNextIntl } from '@tests/support/next-intl'
import { createTableEntry, createTableSnapshot } from '@tests/support/rbms/table-fixture'

const NOT_FOUND = new Error('not-found')
const Empty = () => null

mockNextIntl(ko)
mock.module('next/navigation', () => ({
    notFound: () => {
        throw NOT_FOUND
    },
    unstable_rethrow: () => undefined,
}))
mock.module('@shared/i18n/navigation', () => ({ Link: Empty, getPathname: () => '/', redirect: () => undefined }))
mock.module('@widgets/rbms/table/registered-table-detail', () => ({ RegisteredTableDetail: Empty }))
mock.module('@widgets/rbms/table/table-snapshot-page', () => ({ TableSnapshotPage: Empty }))

const hub = setUpFakeHub()
const { default: TablePage, generateMetadata } = await import('@app/sites/rbms/[locale]/(shell)/tables/[tableId]/page')

const createProps = (tableId: string) => ({ params: Promise.resolve({ locale: 'ko', tableId }) })

beforeEach(() => {
    getQueryClient().clear()
})

describe('게임이 읽는 표', () => {
    test('언어 없는 header.json 의 주소를 bmstable 로 알린다', async () => {
        hub.answer(createTableSnapshot([{ level: '1', entries: [createTableEntry('a1', '1', 'Zeta')] }]))

        expect(await generateMetadata(createProps('insane1'))).toMatchObject({
            title: '発狂BMS難易度表',
            robots: { index: false, follow: true },
            other: { bmstable: '/tables/insane1/header.json' },
        })
        expect(hub.requests.map(({ url, cookie }) => [url, cookie])).toEqual([['/api/rbms/fe/tables/insane1', null]])
    })
})

describe('없는 표와 읽지 못한 표', () => {
    test.each(['blocked', 'none'])('%s 가 없으면 404 다', async (tableId) => {
        hub.reject('IR_TABLE_NOT_FOUND', 404)

        await expect(Promise.resolve(TablePage(createProps(tableId)))).rejects.toBe(NOT_FOUND)
        expect(await generateMetadata(createProps(tableId))).toMatchObject({ title: ko.pages.route.tableDetail.title })
    })

    test('주소에서 바뀐 글자를 되돌려 표를 찾는다', async () => {
        hub.reject('IR_TABLE_NOT_FOUND', 404)
        const urls = ['발광 표', '100%', 'a/b'].map(encodeURIComponent)

        for (const tableId of [...urls, '100%']) await expect(Promise.resolve(TablePage(createProps(tableId)))).rejects.toBe(NOT_FOUND)
        expect([...new Set(hub.requests.map(({ url }) => url))]).toEqual(urls.map((url) => `/api/rbms/tables/${url}`))
    })

    test.each(['insane1', 'none'])('%s 를 읽지 못한 것은 404 가 아니라 오류다', async (tableId) => {
        hub.reject('INTERNAL_ERROR', 500)

        await expect(Promise.resolve(TablePage(createProps(tableId)))).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    })
})
