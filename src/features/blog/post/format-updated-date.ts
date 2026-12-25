import { formatKstDate } from '@shared/lib/date'

export const formatUpdatedDate = (publishedAt: string | null, updatedAt?: string) => {
    if (!publishedAt || !updatedAt || Date.parse(updatedAt) <= Date.parse(publishedAt)) return undefined

    const updatedDate = formatKstDate(updatedAt)

    return updatedDate === formatKstDate(publishedAt) ? undefined : updatedDate
}
