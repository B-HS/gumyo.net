import type { FC } from 'react'

type CvPeriodProps = { period: string }

const SEPARATOR = '～'
const PERIOD_ENDS = 2

/** Writes a period in three lines when it has exactly one `～`. */
export const CvPeriod: FC<CvPeriodProps> = ({ period }) => {
    const ends = period.split(SEPARATOR)
    if (ends.length !== PERIOD_ENDS) return period

    const [start, end] = ends.map((text) => text.trim())

    return (
        <>
            {start}
            <br />
            {SEPARATOR}
            <br />
            {end}
        </>
    )
}
