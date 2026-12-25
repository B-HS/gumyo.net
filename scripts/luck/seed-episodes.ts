import { getDrawDate, getLatestEpisode } from '@shared/luck/lib/episode-schedule'
import { getLuckDb, type LuckDb } from '@shared/luck/server/db/get-db'
import { episodes } from '@shared/luck/server/db/schema'

const BATCH_SIZE = 500

export const seedEpisodes = async (db: LuckDb, latestEpisode = getLatestEpisode()) => {
    const rows = Array.from({ length: latestEpisode }, (_, index) => ({ id: index + 1, drawDate: getDrawDate(index + 1), isDrawn: false }))
    const batches = Array.from({ length: Math.ceil(rows.length / BATCH_SIZE) }, (_, index) =>
        rows.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
    )

    for (const batch of batches) await db.insert(episodes).values(batch).onConflictDoNothing()
    return latestEpisode
}

if (import.meta.main) {
    const db = getLuckDb()
    try {
        process.stdout.write(`1회부터 ${await seedEpisodes(db)}회까지 넣었다\n`)
    } finally {
        db.$client.close()
    }
}
