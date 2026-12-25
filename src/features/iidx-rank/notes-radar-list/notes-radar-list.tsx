import type { FC } from 'react'
import { useLocale } from 'next-intl'
import { NOTES_RADAR_AXES, type NotesRadar } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { EMPTY_VALUE_PLACEHOLDER, NOTES_RADAR_FRACTION_DIGITS } from '@shared/iidx-rank/constants/eamusement-display'
import { FactList } from '@shared/ui/fact-list'

type NotesRadarListProps = {
    notesRadar: NotesRadar
    className?: string
}

export const NotesRadarList: FC<NotesRadarListProps> = ({ notesRadar, className = 'grid-cols-2 sm:grid-cols-3' }) => {
    const locale = useLocale()
    const numberFormat = new Intl.NumberFormat(locale, {
        minimumFractionDigits: NOTES_RADAR_FRACTION_DIGITS,
        maximumFractionDigits: NOTES_RADAR_FRACTION_DIGITS,
    })
    const items = NOTES_RADAR_AXES.map((axis) => {
        const value = notesRadar[axis]

        return { id: axis, label: axis, value: value === null ? EMPTY_VALUE_PLACEHOLDER : numberFormat.format(value) }
    })

    return <FactList items={items} className={className} />
}
