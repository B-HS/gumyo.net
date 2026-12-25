import 'server-only'
import { between, desc, eq } from 'drizzle-orm'
import type { LuckDb } from '@shared/luck/server/db/get-db'
import { episodes, lottoResults, type NewLottoResult } from '@shared/luck/server/db/schema'

export const createLottoRepository = (db: LuckDb) => ({
    findResult: async (episode: number) => db.query.lottoResults.findFirst({ where: eq(lottoResults.episodeId, episode) }),

    findResults: async (fromEpisode: number, toEpisode: number) =>
        db.query.lottoResults.findMany({
            where: between(lottoResults.episodeId, fromEpisode, toEpisode),
            orderBy: desc(lottoResults.episodeId),
        }),

    saveResult: async (result: NewLottoResult) => {
        const drawn = { isDrawn: true, drawDate: result.drawDate }
        const [, , [saved]] = await db.batch([
            db
                .insert(episodes)
                .values({ id: result.episodeId, ...drawn })
                .onConflictDoUpdate({ target: episodes.id, set: drawn }),
            db.insert(lottoResults).values(result).onConflictDoNothing(),
            db.select().from(lottoResults).where(eq(lottoResults.episodeId, result.episodeId)),
        ])
        if (saved === undefined) throw new Error(`${result.episodeId}회 결과가 저장되지 않았다`)
        return saved
    },

    listEpisodes: async (limit: number, offset: number) => db.query.episodes.findMany({ orderBy: desc(episodes.id), limit, offset }),
})

export type LottoRepository = ReturnType<typeof createLottoRepository>
