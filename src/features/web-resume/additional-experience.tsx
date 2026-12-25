'use client'

import { type FC, useId } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeAdditionalExperience } from '@entities/web-resume/web-resume.type'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableText } from '@features/web-resume/editable-text'
import { SectionHeader, type SectionHeaderLabels } from '@features/web-resume/section-header'

export type AdditionalExperienceLabels = { header: SectionHeaderLabels; period: string; description: string; add: string; remove: string }

export type AdditionalExperienceProps = {
    label: string
    items: WebResumeAdditionalExperience[]
    lang: keyof LocalizedText
    labels: AdditionalExperienceLabels
    edit?: {
        onLabelChange: (value: string) => void
        onItemsChange: (items: WebResumeAdditionalExperience[]) => void
        onRemoveSection?: () => void
    }
}

/**
 * Section of dated lines, also used for the sections an editor adds. The labels are templates that get the section title as `{title}`, and all but `add` get the position as `{index}`.
 */
export const AdditionalExperience: FC<AdditionalExperienceProps> = ({ label, items, lang, labels, edit }) => {
    const titleId = useId()

    const changeItem = (index: number, partial: Partial<WebResumeAdditionalExperience>) =>
        edit?.onItemsChange(items.with(index, { ...items[index], ...partial }))

    return (
        <section data-slot='additional-experience' aria-labelledby={titleId} className='print:contents'>
            <SectionHeader
                title={label}
                titleId={titleId}
                labels={labels.header}
                edit={edit && { onTitleChange: edit.onLabelChange, onRemove: edit.onRemoveSection }}
            />
            <ul className='p-1.5 text-sm'>
                {items.map(({ period, description }, index) => (
                    <li key={index} className='flex gap-3 py-1'>
                        <span className='w-30 shrink-0 text-xs text-foreground/75'>
                            {edit ? (
                                <EditableText
                                    value={period[lang]}
                                    label={formatLabel(labels.period, { title: label, index: index + 1 })}
                                    onCommit={(value) => changeItem(index, { period: withLangValue(period, lang, value) })}
                                />
                            ) : (
                                period[lang]
                            )}
                        </span>
                        <span className='inline-flex items-center gap-1'>
                            {edit ? (
                                <>
                                    <EditableText
                                        value={description[lang]}
                                        label={formatLabel(labels.description, { title: label, index: index + 1 })}
                                        onCommit={(value) => changeItem(index, { description: withLangValue(description, lang, value) })}
                                    />
                                    <EditIconButton
                                        action='remove'
                                        label={formatLabel(labels.remove, { title: label, index: index + 1 })}
                                        onClick={() => edit.onItemsChange(items.toSpliced(index, 1))}
                                    />
                                </>
                            ) : (
                                description[lang]
                            )}
                        </span>
                    </li>
                ))}
                {edit ? (
                    <li className='py-1'>
                        <EditIconButton
                            action='add'
                            label={formatLabel(labels.add, { title: label })}
                            onClick={() => edit.onItemsChange([...items, { period: localizedFrom(''), description: localizedFrom('') }])}
                        />
                    </li>
                ) : null}
            </ul>
        </section>
    )
}
