import { z } from 'zod'
import { LOTTO_NUMBERS } from '@shared/luck/constants/lotto'
import type { NewLottoResult } from '@shared/luck/server/db/schema'

const DIGITS = /^\d+$/
const DRAW_DATE = /^\d{8}$/

const countSchema = z.union([z.number(), z.string().regex(DIGITS).transform(Number)]).pipe(z.number().int().nonnegative())
const optionalCountSchema = z.preprocess((value) => (value === '' ? null : value), countSchema.nullish().default(null))
const lottoNumberSchema = countSchema.refine((value) => LOTTO_NUMBERS.includes(value))

export const dhlotteryListSchema = z
    .object({ data: z.object({ list: z.array(z.unknown()).nullish() }).nullish() })
    .transform(({ data }) => data?.list ?? [])

export const dhlotteryEpisodeSchema = z.object({ ltEpsd: countSchema })

export const dhlotteryResultSchema = z
    .object({
        ltEpsd: countSchema,
        ltRflYmd: z.union([z.string(), z.number().transform(String)]).pipe(z.string().regex(DRAW_DATE)),
        tm1WnNo: lottoNumberSchema,
        tm2WnNo: lottoNumberSchema,
        tm3WnNo: lottoNumberSchema,
        tm4WnNo: lottoNumberSchema,
        tm5WnNo: lottoNumberSchema,
        tm6WnNo: lottoNumberSchema,
        bnsWnNo: lottoNumberSchema,
        rnk1WnNope: countSchema,
        rnk1WnAmt: countSchema,
        rnk1SumWnAmt: countSchema,
        rnk2WnNope: countSchema,
        rnk2WnAmt: countSchema,
        rnk2SumWnAmt: countSchema,
        rnk3WnNope: countSchema,
        rnk3WnAmt: countSchema,
        rnk3SumWnAmt: countSchema,
        rnk4WnNope: countSchema,
        rnk4WnAmt: countSchema,
        rnk4SumWnAmt: countSchema,
        rnk5WnNope: countSchema,
        rnk5WnAmt: countSchema,
        rnk5SumWnAmt: countSchema,
        wholEpsdSumNtslAmt: countSchema,
        rlvtEpsdSumNtslAmt: countSchema,
        winType0: optionalCountSchema,
        winType1: optionalCountSchema,
        winType2: optionalCountSchema,
        winType3: optionalCountSchema,
        sumWnNope: optionalCountSchema,
        gmSqNo: optionalCountSchema,
    })
    .transform((item): NewLottoResult => ({
        episodeId: item.ltEpsd,
        num1: item.tm1WnNo,
        num2: item.tm2WnNo,
        num3: item.tm3WnNo,
        num4: item.tm4WnNo,
        num5: item.tm5WnNo,
        num6: item.tm6WnNo,
        bonusNum: item.bnsWnNo,
        drawDate: item.ltRflYmd,
        rank1Winners: item.rnk1WnNope,
        rank1Prize: item.rnk1WnAmt,
        rank1TotalPrize: item.rnk1SumWnAmt,
        rank2Winners: item.rnk2WnNope,
        rank2Prize: item.rnk2WnAmt,
        rank2TotalPrize: item.rnk2SumWnAmt,
        rank3Winners: item.rnk3WnNope,
        rank3Prize: item.rnk3WnAmt,
        rank3TotalPrize: item.rnk3SumWnAmt,
        rank4Winners: item.rnk4WnNope,
        rank4Prize: item.rnk4WnAmt,
        rank4TotalPrize: item.rnk4SumWnAmt,
        rank5Winners: item.rnk5WnNope,
        rank5Prize: item.rnk5WnAmt,
        rank5TotalPrize: item.rnk5SumWnAmt,
        totalSales: item.wholEpsdSumNtslAmt,
        relatedSales: item.rlvtEpsdSumNtslAmt,
        winType0: item.winType0,
        winType1: item.winType1,
        winType2: item.winType2,
        winType3: item.winType3,
        totalWinners: item.sumWnNope,
        gameSeqNo: item.gmSqNo,
    }))
