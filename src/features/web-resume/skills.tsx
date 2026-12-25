'use client'

import { type FC, Fragment, useId } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeSkillGroup } from '@entities/web-resume/web-resume.type'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableItemList, type EditableItemLabels } from '@features/web-resume/editable-item-list'
import { EditableText } from '@features/web-resume/editable-text'
import { SectionHeader, type SectionHeaderLabels } from '@features/web-resume/section-header'

export type SkillsLabels = { header: SectionHeaderLabels; group: { name: string; add: string; remove: string }; skill: EditableItemLabels }

export type SkillsProps = {
    label: string
    groups: WebResumeSkillGroup[]
    lang: keyof LocalizedText
    labels: SkillsLabels
    edit?: { onLabelChange: (value: string) => void; onGroupsChange: (groups: WebResumeSkillGroup[]) => void }
}

/**
 * Skill groups. `group.name` and `group.remove` are templates that get the position as `{index}`. The `skill` labels get the position of their group as `{group}`.
 */
export const Skills: FC<SkillsProps> = ({ label, groups, lang, labels, edit }) => {
    const titleId = useId()

    const changeGroup = (index: number, partial: Partial<WebResumeSkillGroup>) =>
        edit?.onGroupsChange(groups.with(index, { ...groups[index], ...partial }))

    return (
        <section data-slot='skills' aria-labelledby={titleId} className='print:contents'>
            <SectionHeader title={label} titleId={titleId} labels={labels.header} edit={edit && { onTitleChange: edit.onLabelChange }} />
            <div className='grid gap-x-3 gap-y-1 p-1.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]'>
                {groups.map((group, index) => (
                    <Fragment key={index}>
                        <h3 className='inline-flex items-center gap-1 text-sm font-medium'>
                            {edit ? (
                                <>
                                    <EditableText
                                        value={group.name[lang]}
                                        label={formatLabel(labels.group.name, { index: index + 1 })}
                                        onCommit={(value) => changeGroup(index, { name: withLangValue(group.name, lang, value) })}
                                    />
                                    <EditIconButton
                                        action='remove'
                                        label={formatLabel(labels.group.remove, { index: index + 1 })}
                                        onClick={() => edit.onGroupsChange(groups.toSpliced(index, 1))}
                                    />
                                </>
                            ) : (
                                group.name[lang]
                            )}
                        </h3>
                        <EditableItemList
                            items={group.items}
                            variant='text'
                            labels={labels.skill}
                            labelValues={{ group: index + 1 }}
                            edit={edit && { onItemsChange: (items) => changeGroup(index, { items }) }}
                        />
                    </Fragment>
                ))}
                {edit ? (
                    <div>
                        <EditIconButton
                            action='add'
                            label={labels.group.add}
                            onClick={() => edit.onGroupsChange([...groups, { name: localizedFrom(''), items: [] }])}
                        />
                    </div>
                ) : null}
            </div>
        </section>
    )
}
