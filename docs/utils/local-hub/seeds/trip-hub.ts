import { runSql, toSqlText } from '../database'
import { SEED_USER_ID } from './hub'

type HubTripOptions = { source: string; target: string; ownerId: string }

const ADMIN_ID = '00000000-0000-4000-8001-000000000001'
const MEMBER_ID = '00000000-0000-4000-8001-000000000002'
const PROFILE_TABLE = 'trip_profile'
const USER_COLUMNS = ['user_id', 'owner_id', 'author_id', 'reporter_id', 'handled_by', 'invited_by', 'blocker_id', 'blocked_id']

const readColumns = async (database: string) => {
    const rows = await runSql(`
        SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = ${toSqlText(database)} AND table_name LIKE 'trip\\_%' ORDER BY table_name, ordinal_position`)
    const columns = rows
        .trim()
        .split('\n')
        .slice(1)
        .map((row) => row.split('\t'))
    return Object.groupBy(columns, ([table]) => table ?? '')
}

/** Copies the rows of the old trip database, which `trip.ts` fills, to the hub. The two accounts that can sign in become the ones that the hub already has. */
export const copyTripToHub = async ({ source, target, ownerId }: HubTripOptions) => {
    const mapUser = (column: string) =>
        `CASE ${column} WHEN ${toSqlText(ADMIN_ID)} THEN ${toSqlText(ownerId)} WHEN ${toSqlText(MEMBER_ID)} THEN ${toSqlText(SEED_USER_ID)} ELSE ${column} END`
    const statements = Object.entries(await readColumns(target)).map(([table, rows = []]) => {
        const columns = rows.map(([, column = '']) => `\`${column}\``)
        const values = rows.map(([, column = '']) => {
            if (table === PROFILE_TABLE && column === 'user_id') return mapUser('id')
            return USER_COLUMNS.includes(column) ? mapUser(column) : `\`${column}\``
        })
        const origin = table === PROFILE_TABLE ? 'trip_user' : table
        return `DELETE FROM ${table}; INSERT INTO ${table} (${columns.join(', ')}) SELECT ${values.join(', ')} FROM ${source}.${origin};`
    })
    await runSql(
        [
            'SET FOREIGN_KEY_CHECKS = 0;',
            `INSERT INTO user (id, name, email, email_verified, role)
                SELECT id, name, CONCAT('trip.', email), 1, 'user' FROM ${source}.trip_user WHERE id NOT IN (${toSqlText(ADMIN_ID)}, ${toSqlText(MEMBER_ID)});`,
            ...statements,
        ].join('\n'),
        target,
    )
}
