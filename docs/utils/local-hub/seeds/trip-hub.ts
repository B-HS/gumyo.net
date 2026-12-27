import { runSql, toSqlText } from '../database'
import { PRIVACY_VERSION, TERMS_VERSION } from '../../../../src/shared/trip/constants/legal'
import { SEED_USER_ID } from './hub'

type HubTripOptions = { source: string; target: string; ownerId: string }

const ADMIN_ID = '00000000-0000-4000-8001-000000000001'
const MEMBER_ID = '00000000-0000-4000-8001-000000000002'
const PROFILE_TABLE = 'trip_profile'
const ADDED_COLUMNS = ['trip_post.rating', 'trip_post.deleted_by']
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

/**
 * Copies the rows of the old trip database, which `trip.ts` fills, to the hub. The two accounts that can sign in become the ones that the hub already has.
 * Everybody has agreed to the current documents, and the columns that only the hub has start empty.
 */
export const copyTripToHub = async ({ source, target, ownerId }: HubTripOptions) => {
    const mapUser = (column: string) =>
        `CASE ${column} WHEN ${toSqlText(ADMIN_ID)} THEN ${toSqlText(ownerId)} WHEN ${toSqlText(MEMBER_ID)} THEN ${toSqlText(SEED_USER_ID)} ELSE ${column} END`
    const statements = Object.entries(await readColumns(target)).map(([table, rows = []]) => {
        const columns = rows.map(([, column = '']) => `\`${column}\``)
        const values = rows.map(([, column = '']) => {
            if (ADDED_COLUMNS.includes(`${table}.${column}`)) return 'NULL'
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
            ...Object.entries({ terms: TERMS_VERSION, privacy: PRIVACY_VERSION }).map(
                ([document, version]) =>
                    `INSERT IGNORE INTO trip_user_consent (id, user_id, document, version) SELECT UUID(), user_id, ${toSqlText(document)}, ${toSqlText(version)} FROM trip_profile;`,
            ),
            'UPDATE trip_comment SET updated_at = created_at;',
            "UPDATE trip_post AS post JOIN trip_board AS board ON board.id = post.board_id SET post.rating = 4 WHERE board.kind = 'review';",
        ].join('\n'),
        target,
    )
}
