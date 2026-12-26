import { toSqlText } from '../database'

export type SqlValue = string | number | Uint8Array | null

const toSqlValue = (value: SqlValue) => {
    if (value === null) return 'NULL'
    if (typeof value === 'number') return String(value)
    return typeof value === 'string' ? toSqlText(value) : `X'${Buffer.from(value).toString('hex')}'`
}

export const createInsert = (table: string, rows: Record<string, SqlValue>[]) => {
    const [first] = rows
    if (first === undefined) return ''
    const columns = Object.keys(first)
    const values = rows.map((row) => `(${columns.map((column) => toSqlValue(row[column] ?? null)).join(', ')})`)
    return `INSERT INTO ${table} (${columns.map((column) => `\`${column}\``).join(', ')}) VALUES\n${values.join(',\n')};`
}
