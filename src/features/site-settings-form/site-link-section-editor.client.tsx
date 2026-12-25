'use client'

import { Plus } from 'lucide-react'
import { type FC, useId } from 'react'
import { type Control, useFieldArray, useWatch } from 'react-hook-form'
import { FieldError } from '@sharpening/core/components/field'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { SITE_LINK_LIMIT, type SiteLinkSection } from '@entities/site-settings/site-link.schema'
import { SiteLinkRowEditor, type SiteLinkRowLabels } from '@features/site-settings-form/site-link-row-editor.client'
import {
    createSiteLinkRow,
    getSiteSettingsErrorText,
    type SiteSettingsErrorLabels,
    type SiteSettingsFormValues,
} from '@features/site-settings-form/site-settings-form.schema'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionBar } from '@shared/ui/section-bar'

export type SiteLinkSectionLabels = {
    list: string
    countUnit?: string
    add: string
    addText: string
    empty: string
    emptyDescription?: string
    row: SiteLinkRowLabels
}

export type SiteLinkSectionEditorProps = {
    control: Control<SiteSettingsFormValues>
    section: SiteLinkSection
    eyebrow: string
    title: string
    labels: SiteLinkSectionLabels
    errorLabels: SiteSettingsErrorLabels
    linkDetailPath?: string
}

/**
 * Links of one section. `list` and `add` are templates that get the section title as `{section}`.
 */
export const SiteLinkSectionEditor: FC<SiteLinkSectionEditorProps> = ({ control, section, eyebrow, title, labels, errorLabels, linkDetailPath }) => {
    const titleId = useId()
    const { fields, append, move } = useFieldArray({ control, name: section })
    const rows = useWatch({ control, name: section })

    const activeCount = rows.filter(({ isRemoved }) => !isRemoved).length

    return (
        <section data-slot='site-link-section-editor' data-section={section} aria-labelledby={titleId} className='flex min-w-0 flex-col'>
            <SectionBar
                eyebrow={eyebrow}
                title={title}
                titleId={titleId}
                count={activeCount}
                countUnit={labels.countUnit}
                end={
                    <BarButton
                        label={labels.addText}
                        aria-label={formatLabel(labels.add, { section: title })}
                        icon={<Plus className='size-3' />}
                        disabled={activeCount >= SITE_LINK_LIMIT.PER_SECTION}
                        onClick={() => append(createSiteLinkRow())}
                    />
                }
            />
            {activeCount > SITE_LINK_LIMIT.PER_SECTION ? (
                <FieldError data-section-error tabIndex={-1} className='border-b border-border bg-card px-3.5 py-2 leading-normal outline-none'>
                    {getSiteSettingsErrorText(errorLabels, 'sectionFull', SITE_LINK_LIMIT.PER_SECTION)}
                </FieldError>
            ) : null}
            {fields.length > 0 ? (
                <ul
                    aria-label={formatLabel(labels.list, { section: title })}
                    className={cn('grid', linkDetailPath ? 'grid-cols-[minmax(0,1fr)_auto_auto_auto]' : 'grid-cols-[minmax(0,1fr)_auto_auto]')}>
                    {fields.map((field, index) => (
                        <SiteLinkRowEditor
                            key={field.rowKey}
                            control={control}
                            section={section}
                            sectionTitle={title}
                            index={index}
                            isFirst={index === 0}
                            isLast={index === fields.length - 1}
                            labels={labels.row}
                            errorLabels={errorLabels}
                            detailHref={linkDetailPath && field.linkId !== null ? `${linkDetailPath}/${field.linkId}` : undefined}
                            onMove={(to) => move(index, to)}
                        />
                    ))}
                </ul>
            ) : (
                <EmptyState size='inline' title={labels.empty} description={labels.emptyDescription} className='border-b border-border' />
            )}
        </section>
    )
}
