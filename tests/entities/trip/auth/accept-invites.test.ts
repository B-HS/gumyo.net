import { beforeEach, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

type Row = Record<string, unknown>

const rows: { account: Row[]; pending: Row[]; locked: Row[] } = { account: [], pending: [], locked: [] }
const writes: Row[] = []

const createQuery = (result: Row[], lockedResult: Row[] = result) =>
    Object.assign(Promise.resolve(result), { limit: async () => result, for: async () => lockedResult })

const tx = {
    select: (columns: Row) => ({ from: () => ({ where: () => createQuery([], 'role' in columns ? rows.locked : [{ id: 'trip-1' }]) }) }),
    insert: () => ({ values: (values: Row) => ({ onDuplicateKeyUpdate: async () => void writes.push(values) }) }),
    update: () => ({ set: (values: Row) => ({ where: async () => void writes.push(values) }) }),
}
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({
        select: (columns: Row) => ({ from: () => ({ where: () => createQuery('emailVerified' in columns ? rows.account : rows.pending) }) }),
        transaction: (run: (transaction: typeof tx) => Promise<number>) => run(tx),
    }),
}))

const { acceptPendingInvitesForUser, hasWaitingInvite } = await import('@entities/trip/auth/accept-invites')

beforeEach(() => {
    rows.account = [{ email: 'Member@example.com', emailVerified: true }]
    rows.pending = [{ id: 'invite-1', tripId: 'trip-1' }]
    rows.locked = [{ role: 'editor' }]
    writes.length = 0
})

test('메일을 확인한 계정은 초대를 받아 구성원이 된다', async () => {
    expect(await acceptPendingInvitesForUser('user-1')).toEqual({ accepted: 1 })
    expect(writes).toMatchObject([
        { tripId: 'trip-1', userId: 'user-1', role: 'editor' },
        { acceptedAt: expect.any(Date) },
        { updatedAt: expect.any(Date) },
    ])
})

test('메일을 확인하지 않은 계정은 초대를 받지 못한다', async () => {
    rows.account = [{ email: 'member@example.com', emailVerified: false }]

    expect(await acceptPendingInvitesForUser('user-1')).toEqual({ accepted: 0 })
    expect(writes).toEqual([])
})

test('확인하지 않은 계정에 온 초대가 있을 때만 기다리는 초대가 있다고 답한다', async () => {
    const account = { email: 'Member@example.com', emailVerified: false }

    expect(await hasWaitingInvite(account)).toBe(true)
    expect(await hasWaitingInvite({ ...account, emailVerified: true })).toBe(false)
    rows.pending = []
    expect(await hasWaitingInvite(account)).toBe(false)
})

test('그 사이 취소되거나 이미 받은 초대는 건너뛴다', async () => {
    rows.locked = []

    expect(await acceptPendingInvitesForUser('user-1')).toEqual({ accepted: 0 })
    expect(writes).toEqual([])
})
