'use client'

import type { FC } from 'react'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'
import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import { AdditionalExperience } from '@features/web-resume/additional-experience'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { Introduce } from '@features/web-resume/introduce'
import { PersonalProjects } from '@features/web-resume/personal-projects'
import { Skills } from '@features/web-resume/skills'
import { WorkExperience } from '@features/web-resume/work-experience'
import { PROFILE_PICTURE } from '@shared/resume/constants/profile-picture'
import type { ResumeLang } from '@shared/resume/constants/site'
import { createCustomSectionLabels, RESUME_EDIT_LABELS } from '@widgets/resume/resume-content/resume-edit-labels.constant'

type ResumeContentProps = {
    resume: WebResumeData
    lang: ResumeLang
    hasProfilePicture?: boolean
    onChange?: (change: (draft: WebResumeData) => WebResumeData) => void
}

export const ResumeContent: FC<ResumeContentProps> = ({ resume, lang, hasProfilePicture = false, onChange }) => {
    const isEditing = onChange !== undefined

    const patchResume = (partial: Partial<WebResumeData>) => onChange?.((draft) => ({ ...draft, ...partial }))

    const changeLabel = (key: keyof WebResumeData['labels']) => (value: string) =>
        onChange?.((draft) => ({ ...draft, labels: { ...draft.labels, [key]: withLangValue(draft.labels[key], lang, value) } }))

    const changeCustomSection = (index: number, partial: Partial<WebResumeData['customSections'][number]>) =>
        onChange?.((draft) => ({ ...draft, customSections: draft.customSections.with(index, { ...draft.customSections[index], ...partial }) }))

    const removeCustomSection = (index: number) => onChange?.((draft) => ({ ...draft, customSections: draft.customSections.toSpliced(index, 1) }))

    const addCustomSection = () =>
        onChange?.((draft) => ({ ...draft, customSections: [...draft.customSections, { label: localizedFrom(''), items: [] }] }))

    return (
        <div className='flex flex-col pb-20'>
            <Introduce
                profile={resume.profile}
                lang={lang}
                labels={RESUME_EDIT_LABELS.introduce}
                picture={hasProfilePicture ? PROFILE_PICTURE : undefined}
                edit={isEditing ? { onProfileChange: (profile) => patchResume({ profile }) } : undefined}
            />
            <WorkExperience
                label={resume.labels.workExperience[lang]}
                companies={resume.workExperiences}
                lang={lang}
                labels={RESUME_EDIT_LABELS.workExperience}
                edit={
                    isEditing
                        ? { onLabelChange: changeLabel('workExperience'), onCompaniesChange: (workExperiences) => patchResume({ workExperiences }) }
                        : undefined
                }
            />
            <PersonalProjects
                label={resume.labels.projects[lang]}
                block={resume.personalProjects}
                lang={lang}
                labels={RESUME_EDIT_LABELS.personalProjects}
                edit={
                    isEditing
                        ? { onLabelChange: changeLabel('projects'), onBlockChange: (personalProjects) => patchResume({ personalProjects }) }
                        : undefined
                }
            />
            <Skills
                label={resume.labels.skills[lang]}
                groups={resume.skillGroups}
                lang={lang}
                labels={RESUME_EDIT_LABELS.skills}
                edit={isEditing ? { onLabelChange: changeLabel('skills'), onGroupsChange: (skillGroups) => patchResume({ skillGroups }) } : undefined}
            />
            <AdditionalExperience
                label={resume.labels.etc[lang]}
                items={resume.additionalExperiences}
                lang={lang}
                labels={RESUME_EDIT_LABELS.additionalExperience}
                edit={
                    isEditing
                        ? {
                              onLabelChange: changeLabel('etc'),
                              onItemsChange: (additionalExperiences) => patchResume({ additionalExperiences }),
                          }
                        : undefined
                }
            />
            {resume.customSections.map((section, index) => (
                <AdditionalExperience
                    key={index}
                    label={section.label[lang]}
                    items={section.items}
                    lang={lang}
                    labels={createCustomSectionLabels(index + 1)}
                    edit={
                        isEditing
                            ? {
                                  onLabelChange: (value) => changeCustomSection(index, { label: withLangValue(section.label, lang, value) }),
                                  onItemsChange: (items) => changeCustomSection(index, { items }),
                                  onRemoveSection: () => removeCustomSection(index),
                              }
                            : undefined
                    }
                />
            ))}
            {isEditing ? (
                <div className='px-1.5 pt-3 not-print:pb-10'>
                    <EditIconButton action='add' label={RESUME_EDIT_LABELS.addSection} onClick={addCustomSection} />
                </div>
            ) : null}
        </div>
    )
}
