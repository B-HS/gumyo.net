import { z } from 'zod'
import { METRICS_TOKEN_STATES } from '@entities/gumyo/metrics-token/metrics-token.schema'
import { createEnumParam } from '@shared/gumyo/lib/list-query'

export const ALL_STATES = 'all'

/** Conditions in the address of the token list. The hub sends every token, so the screen filters them. Without `state` only usable tokens are shown. */
export const metricsTokenListSchema = z
    .object({ state: createEnumParam([...METRICS_TOKEN_STATES, ALL_STATES]) })
    .transform(({ state }) => ({ state: state === 'active' ? undefined : state }))

export type MetricsTokenListAddress = z.output<typeof metricsTokenListSchema>
