import { beforeEach, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'

const writes: string[] = []
let account: [id: string, emailVerified: boolean] | null = null

const answer = (sql: string) => {
    if (sql.includes('from `trip_trip`')) return [['owner']]
    if (sql.includes('from `trip_user`')) return account === null ? [] : [account]
    if (sql.includes('from `trip_invite`')) return [['first-invite']]
    return sql.startsWith('select') ? [] : [{ insertId: 0 }]
}

const db = drizzle(async (sql) => {
    if (!sql.startsWith('select')) writes.push(sql)
    return { rows: answer(sql) }
})
const transaction = <Result>(run: (tx: typeof db) => Promise<Result>) => run(db)
void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => ({ transaction }) }))

const { inviteMember, removeMember, updateMemberRole } = await import('@entities/trip/trip/trip-member.repository')

const invite = () => inviteMember('trip', ' Member@Example.com ', 'editor', 'owner')

beforeEach(() => {
    writes.length = 0
    account = null
})

test('같은 메일로 먼저 들어간 초대가 있으면 오류 없이 그 초대의 역할을 고친다', async () => {
    expect(await invite()).toEqual({ kind: 'invite', inviteId: 'first-invite' })
    expect(writes[0]).toStartWith('insert into `trip_invite`')
    expect(writes[0]).toEndWith('on duplicate key update `role` = ?, `invited_by` = ?, `accepted_at` = ?')
})

test('메일을 확인한 계정은 바로 구성원이 된다', async () => {
    account = ['member', true]

    expect(await invite()).toEqual({ kind: 'member', userId: 'member' })
    expect(writes[0]).toStartWith('insert into `trip_member`')
})

test('바로 구성원이 되면 전에 보낸 초대를 지워 나중에 옛 역할로 돌아가지 않는다', async () => {
    account = ['member', true]
    await invite()

    expect(writes.filter((sql) => sql.startsWith('delete from `trip_invite`'))).toHaveLength(1)
})

test('메일을 확인하지 않은 계정은 초대로 남긴다', async () => {
    account = ['member', false]

    expect(await invite()).toEqual({ kind: 'invite', inviteId: 'first-invite' })
    expect(writes.filter((sql) => sql.includes('`trip_member`'))).toEqual([])
})

test('소유자는 초대하거나 역할을 바꾸거나 내보낼 수 없다', async () => {
    account = ['owner', true]

    await expect(invite()).rejects.toMatchObject({ message: 'error.ownerAlreadyMember' })
    await expect(updateMemberRole('trip', 'owner', 'viewer')).rejects.toMatchObject({ message: 'error.ownerRoleImmutable' })
    await expect(removeMember('trip', 'owner')).rejects.toMatchObject({ message: 'error.ownerCannotRemove' })
    expect(writes).toEqual([])
})
