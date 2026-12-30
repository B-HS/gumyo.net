'use client'
'use no memo'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { NativeSelect } from '@sharpening/core/components/native-select'
import { EMPTY_TO_NULL, FORM_TEXTAREA_CLASS } from '@features/trip/form/form-value'
import type { InfoSectionsFormInput, InfoSectionsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { InfoTextField } from '@features/trip/info-sections-form/info-text-field'
import { INFO_BLOCK_KINDS } from '@shared/trip/constants/trip'

export type InfoBlockRowProps = {
    sectionIndex: number
    blockIndex: number
}

/**
 * Fields of one block. A day table takes no input, but fields with an error stay visible so that the error can be fixed.
 */
export const InfoBlockRow: FC<InfoBlockRowProps> = ({ sectionIndex, blockIndex }) => {
    const t = useTranslations('tripEditor.infoBlock')
    const { control, register, getFieldState } = useFormContext<InfoSectionsFormInput, unknown, InfoSectionsFormValues>()
    const blockName = `items.${sectionIndex}.blocks.${blockIndex}` as const
    const formState = useFormState({ control, name: blockName })
    const kind = useWatch({ control, name: `${blockName}.kind` })

    const isDayTable = kind === 'day_table'
    const hasFields = !isDayTable || getFieldState(blockName, formState).invalid

    return (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            <TripFormField
                htmlFor={`info-items-${sectionIndex}-blocks-${blockIndex}-kind`}
                label={t('kind')}
                error={getFieldState(`${blockName}.kind`, formState).error?.message}>
                {(controlProps) => (
                    <NativeSelect {...controlProps} {...register(`${blockName}.kind`)}>
                        {INFO_BLOCK_KINDS.map((blockKind) => (
                            <option key={blockKind} value={blockKind}>
                                {t(`kinds.${blockKind}`)}
                            </option>
                        ))}
                    </NativeSelect>
                )}
            </TripFormField>
            {isDayTable ? <p className='self-center text-xs text-muted-foreground lg:col-span-3'>{t('dayTableHint')}</p> : null}
            {hasFields ? (
                <>
                    <InfoTextField name={`${blockName}.emphasis`} label={t('emphasis')} options={EMPTY_TO_NULL} className='lg:col-span-3' />
                    <InfoTextField
                        name={`${blockName}.text`}
                        label={t('body')}
                        options={EMPTY_TO_NULL}
                        isMultiline
                        inputClassName={FORM_TEXTAREA_CLASS}
                        className='sm:col-span-2 lg:col-span-4'
                    />
                    <InfoTextField name={`${blockName}.linkLabel`} label={t('linkLabel')} options={EMPTY_TO_NULL} />
                    <InfoTextField
                        name={`${blockName}.linkUrl`}
                        label={t('linkUrl')}
                        options={EMPTY_TO_NULL}
                        type='url'
                        placeholder='https://'
                        className='lg:col-span-3'
                    />
                </>
            ) : null}
        </div>
    )
}
