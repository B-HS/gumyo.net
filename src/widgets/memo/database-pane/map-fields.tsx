'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { type MemoProperty, type MemoSource, type MemoView, VIEW_HEIGHTS } from '@entities/memo/database/database.schema'
import { findPlaceProperty, listPlaceProperties } from '@entities/memo/database/map'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

/** Which places a map shows. Only where it stands in a text can it be higher or lower. */
export const MapFields: FC<{ source: MemoSource; view: MemoView }> = ({ source, view }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { changeViewConfig } = useStructureCommands()

    const property = findPlaceProperty(source, view)
    if (property === null) return <p className='text-2xs leading-4 text-muted-foreground'>{t('map.noPlaceDescription')}</p>
    const height = view.config.map?.height ?? 'medium'
    const save = (changes: { propertyId?: MemoProperty['id']; height?: (typeof VIEW_HEIGHTS)[number] }) =>
        changeViewConfig(view, { map: { propertyId: property.id, height, ...changes } })

    return (
        <>
            <FormField label={t('map.property')} htmlFor={`${id}-property`}>
                <OptionSelect
                    id={`${id}-property`}
                    options={listPlaceProperties(source).map((other) => ({ value: other.id, label: other.name }))}
                    value={property.id}
                    onValueChange={(propertyId) => save({ propertyId })}
                />
            </FormField>
            {view.blockId === null ? null : (
                <FormField label={t('map.height')} htmlFor={`${id}-height`}>
                    <OptionSelect
                        id={`${id}-height`}
                        options={VIEW_HEIGHTS.map((other) => ({ value: other, label: t(`database.cardSizeOption.${other}`) }))}
                        value={height}
                        onValueChange={(next) => save({ height: next })}
                    />
                </FormField>
            )}
        </>
    )
}
