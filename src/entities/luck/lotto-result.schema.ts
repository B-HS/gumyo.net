import { z } from 'zod'

/** The public API answers in this order of keys. */
export const lottoResultSchema = z.object({
    id: z.int(),
    episodeId: z.int(),
    num1: z.int(),
    num2: z.int(),
    num3: z.int(),
    num4: z.int(),
    num5: z.int(),
    num6: z.int(),
    bonusNum: z.int(),
    drawDate: z.string(),
    rank1Winners: z.int(),
    rank1Prize: z.int(),
    rank1TotalPrize: z.int(),
    rank2Winners: z.int(),
    rank2Prize: z.int(),
    rank2TotalPrize: z.int(),
    rank3Winners: z.int(),
    rank3Prize: z.int(),
    rank3TotalPrize: z.int(),
    rank4Winners: z.int(),
    rank4Prize: z.int(),
    rank4TotalPrize: z.int(),
    rank5Winners: z.int(),
    rank5Prize: z.int(),
    rank5TotalPrize: z.int(),
    totalSales: z.int(),
    relatedSales: z.int(),
    winType0: z.int().nullable(),
    winType1: z.int().nullable(),
    winType2: z.int().nullable(),
    winType3: z.int().nullable(),
    totalWinners: z.int().nullable(),
    gameSeqNo: z.int().nullable(),
})

export const lottoDrawsSchema = z.object({
    latestEpisode: z.int(),
    result: lottoResultSchema.nullable(),
    recentResults: z.array(lottoResultSchema),
})

export const lottoEpisodesSchema = z.array(z.object({ id: z.int(), drawDate: z.string().nullable(), isDrawn: z.boolean() }))

export type LottoResult = z.infer<typeof lottoResultSchema>
