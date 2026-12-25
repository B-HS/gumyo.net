import { z } from 'zod'
import { FORECAST_KINDS } from '@entities/gumyo/weather/weather.schema'
import { createEnumParam } from '@shared/gumyo/lib/list-query'

/** Condition in the address of the kept forecasts. The screen applies it, because the hub sends every entry at once. */
export const weatherCacheListSchema = z.object({ kind: createEnumParam(FORECAST_KINDS) })
