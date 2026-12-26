type Details = Readonly<Record<string, unknown>> | undefined

const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600
const LONGEST_COUNT = 120

/** Reads the seconds that the hub sent in `Retry-After`, or `null` when it did not say how long to wait. */
export const getRetrySeconds = (details: Details) => {
    const seconds = details?.retryAfterSeconds
    return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null
}

/** Puts the wait in a unit that reads well. The unit is `unknown` when the hub did not say how long. The values fit a `select` in the messages of a site. */
export const getRetryWait = (details: Details) => {
    const seconds = getRetrySeconds(details)
    if (seconds === null) return { unit: 'unknown', count: 0 } as const
    if (seconds <= LONGEST_COUNT) return { unit: 'second', count: seconds } as const

    const minutes = Math.ceil(seconds / SECONDS_PER_MINUTE)
    if (minutes <= LONGEST_COUNT) return { unit: 'minute', count: minutes } as const
    return { unit: 'hour', count: Math.ceil(seconds / SECONDS_PER_HOUR) } as const
}

export type RetryWait = ReturnType<typeof getRetryWait>
