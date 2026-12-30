import { MS_PER_DAY } from '@shared/lib/date-only'

const NIGHTS_TO_DAYS_OFFSET = 1

type TripLengthSource = {
    startDate: string
    endDate: string
    nights: number | null
    days: number | null
}

export const resolveTripLength = ({ startDate, endDate, nights, days }: TripLengthSource) => {
    if (nights !== null && days !== null) return { nights, days }
    const autoNights = (Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY
    return { nights: autoNights, days: autoNights + NIGHTS_TO_DAYS_OFFSET }
}

export const formatTripLength = (source: TripLengthSource, locale = 'ko') => {
    const { nights, days } = resolveTripLength(source)
    if (locale === 'en') return `${nights} nights ${days} days`
    if (locale === 'ja') return `${nights}泊 ${days}日`
    return `${nights}박 ${days}일`
}
