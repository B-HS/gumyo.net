import { Database } from 'bun:sqlite'
import { toSqlText } from '../database'

const HUB_TABLES = { episodes: 'luck_episodes', lotto_results: 'luck_results' }

const toSqlValue = (value: unknown) => {
    if (value === null) return 'NULL'
    return typeof value === 'number' ? String(value) : toSqlText(String(value))
}

/** Writes the rows of the old luck database, which `luck.ts` fills, as SQL for the hub. */
export const createHubLuckData = (databasePath: string) => {
    const database = new Database(databasePath, { readonly: true })
    const statements = Object.entries(HUB_TABLES).map(([source, target]) => {
        const query = database.query(`SELECT * FROM ${source}`)
        const rows = query.values().map((row) => `(${row.map(toSqlValue).join(', ')})`)
        return `INSERT INTO ${target} (${query.columnNames.join(', ')}) VALUES ${rows.join(', ')};`
    })
    database.close()
    return statements.join('\n')
}
