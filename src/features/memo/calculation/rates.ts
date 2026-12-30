import { z } from 'zod'
import type { CurrencyCode } from '@features/memo/calculation/units'
import { EXCHANGE_RATE_ORIGIN } from '@shared/constants/exchange-rate-origin'
import { toDateOnly } from '@shared/lib/date-only'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

/** How much of each currency one euro is. */
export type Rates = ReadonlyMap<CurrencyCode, number>

const STORAGE_KEY = 'memo:exchange-rates'
const BASE = 'EUR'
const TIMEOUT_MS = 8_000
/** After a failure, so that typing does not ask again and again. */
const RETRY_AFTER_MS = 60_000

const storedSchema = z.object({ day: z.string(), rates: z.array(z.tuple([z.string(), z.number().positive()])) })
const responseSchema = z.array(z.object({ quote: z.string(), rate: z.number().positive() }))

type RateStore = { day: string | null; rates: Rates | null; loading: Promise<Rates | null> | null; failedAt: number }

const store: RateStore = { day: null, rates: null, loading: null, failedAt: 0 }

const readStored = () => {
    if (store.rates !== null) return
    const stored = parseStoredJson(window.localStorage.getItem(STORAGE_KEY), storedSchema)
    if (stored === null) return
    store.day = stored.day
    store.rates = new Map(stored.rates)
}

const ask = async () => {
    const response = await fetch(`${EXCHANGE_RATE_ORIGIN}/v2/rates?base=${BASE}`, { signal: AbortSignal.timeout(TIMEOUT_MS), credentials: 'omit' })
    if (!response.ok) throw new Error(`exchange rates: ${response.status}`)
    const rows = responseSchema.parse(await response.json())
    const rates: [string, number][] = [[BASE, 1], ...rows.map(({ quote, rate }): [string, number] => [quote, rate])]
    store.day = toDateOnly(new Date())
    store.rates = new Map(rates)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: store.day, rates }))
    return store.rates
}

/** What is known by now, however old it is. */
export const readRates = () => {
    readStored()
    return store.rates
}

/** Asks for the rates of today, once a day and only when somebody turns money into other money. The browser asks, and not the hub. */
export const loadRates = async () => {
    readStored()
    if (store.day === toDateOnly(new Date())) return store.rates
    if (store.loading === null && Date.now() - store.failedAt > RETRY_AFTER_MS)
        store.loading = ask()
            .catch(() => {
                store.failedAt = Date.now()
                return store.rates
            })
            .finally(() => {
                store.loading = null
            })
    return store.loading ?? store.rates
}
