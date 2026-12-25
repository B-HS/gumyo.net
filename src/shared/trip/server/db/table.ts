import { mysqlTableCreator } from 'drizzle-orm/mysql-core'

export const TABLE_PREFIX = 'trip_'
export const MIGRATIONS_TABLE = 'trip___drizzle_migrations'

export const tripTable = mysqlTableCreator((name) => `${TABLE_PREFIX}${name}`)
