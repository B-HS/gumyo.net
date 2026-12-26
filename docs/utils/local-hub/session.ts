import { Database } from 'bun:sqlite'
import { getSessionToken, type SignedInRole } from './accounts'
import { hasRow, toSqlText } from './database'
import { type AppSide, getSqlitePath, type Slot } from './slot'

const hasSqliteSession = (path: string, token: string) => {
    const database = new Database(path, { readonly: true })
    try {
        return database.query('SELECT 1 FROM session WHERE token = ?').get(token) !== null
    } finally {
        database.close()
    }
}

export const hasSession = async (slot: Slot, side: AppSide, role: SignedInRole) => {
    const token = getSessionToken(role)
    const { site, databases } = slot
    if (site === 'iidx-rank') {
        return side === 'old'
            ? hasSqliteSession(getSqlitePath(slot, side), token)
            : hasRow(`SELECT 1 FROM site_session WHERE token_hash = SHA2(${toSqlText(token)}, 256)`, databases.hub)
    }
    if (site === 'trip' && side === 'old') return hasRow(`SELECT 1 FROM trip_session WHERE token = ${toSqlText(token)}`, databases.old)
    if (site === 'trender' && side === 'old') return hasRow(`SELECT 1 FROM sessions WHERE id = ${toSqlText(token)}`, databases.old)
    if (site === 'rbms') return hasRow(`SELECT 1 FROM site_session WHERE token_hash = SHA2(${toSqlText(token)}, 256)`, databases.hub)
    return hasRow(`SELECT 1 FROM session WHERE token = ${toSqlText(token)}`, databases.hub)
}
