'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { memoValueSchema } from '@entities/memo/database/value.schema'
import type { MemoProperty, MemoPropertyConfig } from '@entities/memo/database/database.schema'
import { FixedValueField } from '@features/memo/automation/fixed-value-field'
import { FormField } from '@shared/ui/form-field'

type DefaultValueFieldProps = {
    /** As the form has it, with options that the hub may not know yet. */
    property: Pick<MemoProperty, 'type' | 'options' | 'config'>
    onChange: (config: MemoPropertyConfig) => void
}

const FIELD_ID = 'default-value'

/** What new rows have in a property. Nobody sees a change of it in the rows that are there. */
export const DefaultValueField: FC<DefaultValueFieldProps> = ({ property, onChange }) => {
    const t = useTranslations('memo.database')
    const { config } = property
    const label = t('defaultValue')

    return (
        <FormField label={label} htmlFor={FIELD_ID} hint={t(property.type === 'status' ? 'defaultValueStatusHint' : 'defaultValueHint')}>
            <FixedValueField
                property={{ id: FIELD_ID, name: label, description: null, position: '', mirrorOf: null, deletedAt: null, ...property }}
                given={config.default ?? null}
                label={label}
                noneLabel={t('defaultValueNone')}
                onChange={(given) => onChange({ ...config, default: memoValueSchema.safeParse(given).data })}
            />
        </FormField>
    )
}
