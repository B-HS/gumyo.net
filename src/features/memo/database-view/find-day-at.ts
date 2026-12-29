import { countDaysBetweenDateOnly } from '@shared/lib/date-only'

/** Any day does. Only the difference between two counts. */
const EPOCH = '1970-01-01'

/** Which day of a month on the screen a point is on, or `null` beside it. */
export const findDayAt = ({ x, y }: { x: number; y: number }) => {
    const day = document
        .elementsFromPoint(x, y)
        .map((element) => element.getAttribute('data-day'))
        .find((found) => found !== null)
    return day === undefined || day === null ? null : countDaysBetweenDateOnly(EPOCH, day)
}
