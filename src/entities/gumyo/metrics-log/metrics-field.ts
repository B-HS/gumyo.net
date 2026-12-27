import type { MetricsLog } from '@entities/gumyo/metrics-log/metrics-log.schema'

const FIELD_NAME = /^[\w-]+$/
const SEPARATOR = '.'

const isBranch = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Paths of every number in a report, such as `cpu.cores.0.usage`. A name that the hub cannot look up is left out with all that is below it. */
export const listMetricsFields = (payload: MetricsLog['payload'], parent = ''): string[] =>
    Object.entries(payload).flatMap(([name, value]) => {
        if (!FIELD_NAME.test(name)) return []
        const path = parent === '' ? name : [parent, name].join(SEPARATOR)
        if (typeof value === 'number') return [path]
        return isBranch(value) ? listMetricsFields(value, path) : []
    })
