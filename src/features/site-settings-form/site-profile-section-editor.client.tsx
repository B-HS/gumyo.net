'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import {
    getSiteSettingsErrorText,
    type SiteProfileTextField as SiteProfileTextFieldName,
    type SiteSettingsErrorLabels,
    type SiteSettingsFormValues,
} from '@features/site-settings-form/site-settings-form.schema'
import { SiteProfileTextField, type SiteProfileTextFieldLabels } from '@features/site-settings-form/site-profile-text-field.client'
import { DateInput } from '@shared/ui/date-input'
import { SectionBar } from '@shared/ui/section-bar'
import { SettingsRow } from '@shared/ui/settings-row'

export type SiteProfileSectionLabels = {
    eyebrow: string
    title: string
    fields: Record<SiteProfileTextFieldName, SiteProfileTextFieldLabels>
    startedOn: SiteProfileTextFieldLabels & { clear: string }
}

export type SiteProfileSectionEditorProps = {
    control: Control<SiteSettingsFormValues>
    labels: SiteProfileSectionLabels
    errorLabels: SiteSettingsErrorLabels
}

const FIELDS_BEFORE_STARTED_ON = ['name', 'handle', 'roleLabel', 'tagline', 'logBio'] as const

export const SiteProfileSectionEditor: FC<SiteProfileSectionEditorProps> = ({ control, labels, errorLabels }) => {
    const id = useId()
    const startedOn = useController({ control, name: 'profile.startedOn' })

    const titleId = `${id}-title`
    const startedOnId = `${id}-started-on`

    return (
        <section data-slot='site-profile-section-editor' aria-labelledby={titleId} tabIndex={-1} className='flex min-w-0 flex-col outline-none'>
            <SectionBar eyebrow={labels.eyebrow} title={labels.title} titleId={titleId} />
            {FIELDS_BEFORE_STARTED_ON.map((field) => (
                <SiteProfileTextField key={field} control={control} field={field} labels={labels.fields[field]} errorLabels={errorLabels} />
            ))}
            <SettingsRow
                label={labels.startedOn.label}
                htmlFor={startedOnId}
                description={labels.startedOn.description}
                error={getSiteSettingsErrorText(errorLabels, startedOn.fieldState.error?.message)}
                controlClassName='px-2'>
                <DateInput
                    id={startedOnId}
                    ariaLabel={labels.startedOn.label}
                    placeholder={labels.startedOn.placeholder}
                    clearLabel={labels.startedOn.clear}
                    value={startedOn.field.value}
                    onChange={startedOn.field.onChange}
                    onClear={() => startedOn.field.onChange(null)}
                />
            </SettingsRow>
            <SiteProfileTextField control={control} field='location' labels={labels.fields.location} errorLabels={errorLabels} />
        </section>
    )
}
