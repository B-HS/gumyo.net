'use client'

import { type FC, useId } from 'react'
import type { LocalizedText, WebResumeCompany } from '@entities/web-resume/web-resume.type'
import { ResumeSection, type ResumeSectionLabels } from '@features/web-resume/section'
import { SectionHeader, type SectionHeaderLabels } from '@features/web-resume/section-header'

export type PersonalProjectsProps = {
    label: string
    block: WebResumeCompany
    lang: keyof LocalizedText
    labels: { header: SectionHeaderLabels; block: ResumeSectionLabels }
    edit?: { onLabelChange: (value: string) => void; onBlockChange: (block: WebResumeCompany) => void }
}

export const PersonalProjects: FC<PersonalProjectsProps> = ({ label, block, lang, labels, edit }) => {
    const titleId = useId()

    return (
        <section data-slot='personal-projects' aria-labelledby={titleId} className='print:contents'>
            <SectionHeader title={label} titleId={titleId} labels={labels.header} edit={edit && { onTitleChange: edit.onLabelChange }} />
            <ResumeSection company={block} lang={lang} labels={labels.block} edit={edit && { onCompanyChange: edit.onBlockChange }} />
        </section>
    )
}
