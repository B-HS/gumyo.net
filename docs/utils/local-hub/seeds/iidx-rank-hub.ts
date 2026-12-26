import { Database } from 'bun:sqlite'
import { ACCOUNTS, getSessionToken } from '../accounts'
import { toSqlText } from '../database'

const SITE = 'iidx'
const SESSION_EXPIRES_AT = '2036-01-01'
const ISO_TIME = /^(\d{4}-\d{2}-\d{2})T([\d:.]+)Z$/
const TIME_COLUMNS = new Set(['created_at', 'updated_at'])
const RENAMED_COLUMNS = new Map([['user_id', 'account_id']])

const TABLES = {
    user: { name: 'iidx_account', omitted: ['email_verified', 'image', 'role'], renamed: new Map<string, string>() },
    user_profile: { name: 'iidx_profile' },
    user_follow: { name: 'iidx_follow' },
    user_block: { name: 'iidx_block' },
    catalog_charts: { name: 'iidx_chart' },
    catalog_source: { name: 'iidx_catalog_source', renamed: new Map([['updated_at', 'updated_on']]) },
    eamusement_import: { name: 'iidx_import' },
    user_record: { name: 'iidx_record' },
    user_record_history: { name: 'iidx_record_history' },
    user_record_revision: { name: 'iidx_record_revision' },
    board_post: { name: 'iidx_post' },
    board_comment: { name: 'iidx_comment' },
    uploaded_file: { name: 'iidx_file' },
} satisfies Record<string, { name: string; omitted?: readonly string[]; renamed?: ReadonlyMap<string, string> }>

const toTime = (milliseconds: number) => toSqlText(new Date(milliseconds).toISOString().replace(ISO_TIME, '$1 $2'))

const toSqlValue = (column: string, value: unknown) => {
    if (value === null) return 'NULL'
    if (typeof value === 'number') return TIME_COLUMNS.has(column) ? toTime(value) : String(value)
    return toSqlText(String(value).replace(ISO_TIME, '$1 $2'))
}

/**
 * Writes the rows of the old iidx-rank database, which `iidx-rank.ts` fills, as SQL for the hub. The member signs in with a password, and
 * the administrator through the hub, because a password makes nobody an administrator there.
 * @param ownerId - the administrator of the hub
 */
export const createHubIidxData = (databasePath: string, ownerId: string) => {
    const database = new Database(databasePath, { readonly: true })
    const statements = Object.entries(TABLES).map(([source, target]) => {
        const {
            name,
            omitted = [],
            renamed = RENAMED_COLUMNS,
        }: { name: string; omitted?: readonly string[]; renamed?: ReadonlyMap<string, string> } = target
        const query = database.query<Record<string, unknown>, []>(`SELECT * FROM ${source}`)
        const columns = query.columnNames.filter((column) => !omitted.includes(column))
        const rows = query.all().map((row) => `(${columns.map((column) => toSqlValue(column, row[column])).join(', ')})`)
        const names = columns.map((column) => `\`${renamed.get(column) ?? column}\``).join(', ')
        return rows.length === 0 ? '' : `INSERT INTO ${name} (${names}) VALUES ${rows.join(', ')};`
    })
    const passwords = database
        .query<{ user_id: string; password: string }, []>('SELECT user_id, password FROM account')
        .all()
        .map(({ user_id, password }) => `UPDATE iidx_account SET password = ${toSqlText(password)} WHERE id = ${toSqlText(user_id)};`)
    database.close()

    const [admin, user, owner] = [ACCOUNTS.admin.email, ACCOUNTS.user.email, ownerId].map(toSqlText)
    const [adminToken, userToken] = [getSessionToken('admin'), getSessionToken('user')].map(toSqlText)
    return [
        'SET FOREIGN_KEY_CHECKS = 0;',
        ...statements,
        ...passwords,
        `UPDATE iidx_account SET user_id = ${owner}, linked_at = created_at WHERE email = ${admin};`,
        `INSERT INTO site_session (token_hash, site, user_id, hub_session_id, expires_at)
            SELECT SHA2(token, 256), '${SITE}', user_id, id, '${SESSION_EXPIRES_AT}' FROM session WHERE token = ${adminToken};`,
        `INSERT INTO site_session (token_hash, site, account_id, expires_at)
            SELECT SHA2(${userToken}, 256), '${SITE}', id, '${SESSION_EXPIRES_AT}' FROM iidx_account WHERE email = ${user};`,
        'SET FOREIGN_KEY_CHECKS = 1;',
    ].join('\n')
}
