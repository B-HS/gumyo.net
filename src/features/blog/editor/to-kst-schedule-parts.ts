import { formatKstTime, toKstParts } from '@shared/lib/date'

export const toKstScheduleParts = (isoDate: string) => {
    const { year, month, day } = toKstParts(isoDate)

    return { date: `${year}-${month}-${day}`, time: formatKstTime(isoDate) }
}
