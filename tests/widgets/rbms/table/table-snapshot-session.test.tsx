import { expect, mock, test } from 'bun:test'
import type { FC, PropsWithChildren, ReactElement } from 'react'
import { createTableSnapshot } from '@tests/support/rbms/table-fixture'

const Empty: FC<PropsWithChildren> = () => null
const readSession = mock<() => Promise<{ user: { id: string; loginId: string | null } } | null>>()

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({ unstable_rethrow: () => undefined }))
mock.module('@entities/rbms/auth/session.server', () => ({ readSession }))
mock.module('@shared/rbms/api/rbms-server-request', () => ({ fetchRbmsAsViewer: () => Promise.reject(new Error('down')) }))
mock.module('@widgets/rbms/table/table-snapshot-workspace', () => ({ TableSnapshotWorkspace: Empty }))

const { TableSnapshotSession } = await import('@widgets/rbms/table/table-snapshot-session')

const readInitialViewer = async () => {
    const element = (await TableSnapshotSession({ detail: createTableSnapshot([]), tableUrl: '' })) as ReactElement<{
        children: ReactElement<{ initialViewer: unknown }>
    }>
    return element.props.children.props.initialViewer
}

test('서버가 세션을 읽지 못하면 비로그인으로 정하지 않고 브라우저에 맡긴다', async () => {
    readSession.mockRejectedValueOnce(new Error('down'))
    expect(await readInitialViewer()).toEqual({ status: 'pending' })

    readSession.mockResolvedValueOnce(null)
    expect(await readInitialViewer()).toEqual({ status: 'guest' })
})

test('기록을 읽지 못해도 누가 보는지는 넘긴다', async () => {
    readSession.mockResolvedValueOnce({ user: { id: 'user-1', loginId: 'hong' } })

    expect(await readInitialViewer()).toEqual({ status: 'player', userId: 'user-1' })
})
