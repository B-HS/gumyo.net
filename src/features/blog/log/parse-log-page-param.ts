import { parsePositiveInt } from '@shared/lib/parse-positive-int'

const LOG_PAGE_MAX = 999_999

export const parseLogPageParam = (value: string) => {
    const page = parsePositiveInt(value)
    return page !== null && page <= LOG_PAGE_MAX ? page : null
}
