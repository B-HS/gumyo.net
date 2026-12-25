'use client'

import { useId } from 'react'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { GroupField } from '@features/scan-cropper/save-panel/group-field'

export type ColorRangeGroupProps<T extends string> = {
    options: readonly { value: T; label: string; color: string }[]
    value: T
    onChange: (value: T) => void
    label: string
    columns: 3 | 4
}

export const ColorRangeGroup = <T extends string>({ options, value, onChange, label, columns }: ColorRangeGroupProps<T>) => {
    const labelId = useId()

    return (
        <GroupField label={label} labelId={labelId}>
            <SegmentedControl
                aria-labelledby={labelId}
                columns={columns}
                value={value}
                onChange={onChange}
                options={options.map((option) => ({
                    value: option.value,
                    label: (
                        <>
                            <ColorSwatch size={8} style={{ backgroundColor: option.color }} />
                            <span className='truncate leading-normal'>{option.label}</span>
                        </>
                    ),
                }))}
            />
        </GroupField>
    )
}
