'use client'

import { type FC, useId } from 'react'
import { localizedFrom } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeCompany } from '@entities/web-resume/web-resume.type'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { ResumeSection, type ResumeSectionLabels } from '@features/web-resume/section'
import { SectionHeader, type SectionHeaderLabels } from '@features/web-resume/section-header'

export type WorkExperienceProps = {
    label: string
    companies: WebResumeCompany[]
    lang: keyof LocalizedText
    labels: { header: SectionHeaderLabels; company: ResumeSectionLabels; addCompany: string }
    edit?: { onLabelChange: (value: string) => void; onCompaniesChange: (companies: WebResumeCompany[]) => void }
}

export const WorkExperience: FC<WorkExperienceProps> = ({ label, companies, lang, labels, edit }) => {
    const titleId = useId()

    const handleAddCompany = () =>
        edit?.onCompaniesChange([
            ...companies,
            { name: localizedFrom(''), period: localizedFrom(''), location: localizedFrom(''), role: localizedFrom(''), projects: [] },
        ])

    return (
        <section data-slot='work-experience' aria-labelledby={titleId} className='print:contents'>
            <SectionHeader title={label} titleId={titleId} labels={labels.header} edit={edit && { onTitleChange: edit.onLabelChange }} />
            {companies.map((company, index) => (
                <ResumeSection
                    key={index}
                    company={company}
                    position={index + 1}
                    lang={lang}
                    labels={labels.company}
                    edit={
                        edit && {
                            onCompanyChange: (next) => edit.onCompaniesChange(companies.with(index, next)),
                            onRemove: () => edit.onCompaniesChange(companies.toSpliced(index, 1)),
                        }
                    }
                />
            ))}
            {edit ? (
                <div className='px-1.5 pb-1.5'>
                    <EditIconButton action='add' label={labels.addCompany} onClick={handleAddCompany} />
                </div>
            ) : null}
        </section>
    )
}
