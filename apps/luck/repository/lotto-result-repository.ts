import { between, desc, eq } from 'drizzle-orm'
import { lottoResults } from '@db/schema'
import type { DrizzleDb } from '@db/index'

export type LottoResultRow = typeof lottoResults.$inferSelect
export type NewLottoResult = typeof lottoResults.$inferInsert

export type LottoResultRepository = {
    findByEpisode: (episodeId: number) => PromiseLike<LottoResultRow | undefined>
    findRange: (fromEpisode: number, toEpisode: number) => PromiseLike<LottoResultRow[]>
    insert: (data: NewLottoResult) => PromiseLike<unknown>
}

export const createLottoResultRepository = (db: DrizzleDb): LottoResultRepository => ({
    findByEpisode: (episodeId: number) =>
        db.query.lottoResults.findFirst({
            where: eq(lottoResults.episodeId, episodeId),
        }),

    findRange: (fromEpisode: number, toEpisode: number) =>
        db.query.lottoResults.findMany({
            where: between(lottoResults.episodeId, fromEpisode, toEpisode),
            orderBy: desc(lottoResults.episodeId),
        }),

    insert: (data: NewLottoResult) => db.insert(lottoResults).values(data).onConflictDoNothing(),
})
