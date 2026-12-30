import { z } from 'zod'

/** The two hashes that name a chart. */
export const chartHashSchema = z.object({ md5: z.string(), sha256: z.string() })

/** Enough of a chart to list it. */
export const chartRefSchema = chartHashSchema.extend({ title: z.string(), artist: z.string() })

export const chartLevelSchema = z.number().int().nullable()
