'use client'

import { ExternalLink } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeCompany } from '@entities/web-resume/web-resume.type'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableItemList, type EditableItemLabels } from '@features/web-resume/editable-item-list'
import { EditableText } from '@features/web-resume/editable-text'
import { NEW_TAB_HINT } from '@features/web-resume/new-tab-hint.constant'
import { ExternalAnchor } from '@shared/ui/external-anchor'

type CompanyTextField = Exclude<keyof WebResumeCompany, 'projects'>
type CompanyProject = WebResumeCompany['projects'][number]

export type ResumeSectionLabels = Record<CompanyTextField, string> & {
    remove: string
    project: { title: string; site: string; add: string; remove: string }
    line: { text: string; add: string; remove: string }
    skill: EditableItemLabels
}

export type ResumeSectionProps = {
    company: WebResumeCompany
    position?: number
    lang: keyof LocalizedText
    labels: ResumeSectionLabels
    edit?: { onCompanyChange: (company: WebResumeCompany) => void; onRemove?: () => void }
}

/**
 * One company, or the block of personal projects. All labels are templates that get the `position` of the company as `{company}`; a block without a position needs labels without it.
 * The labels of `project`, `line` and `skill` also get `{project}`, those of `line` get `{line}`, and those of `skill` get `{index}`.
 */
export const ResumeSection: FC<ResumeSectionProps> = ({ company, position, lang, labels, edit }) => {
    const companyValues: Readonly<Record<string, number>> = position === undefined ? {} : { company: position }

    const fillLabel = (label: string, values?: Readonly<Record<string, number>>) => formatLabel(label, { ...companyValues, ...values })

    const changeCompany = (partial: Partial<WebResumeCompany>) => edit?.onCompanyChange({ ...company, ...partial })

    const changeProject = (index: number, partial: Partial<CompanyProject>) =>
        changeCompany({ projects: company.projects.with(index, { ...company.projects[index], ...partial }) })

    const changeLines = (projectIndex: number, description: CompanyProject['description']) => changeProject(projectIndex, { description })

    const changeLine = (projectIndex: number, lineIndex: number, value: string) => {
        const { description } = company.projects[projectIndex]
        changeLines(projectIndex, description.with(lineIndex, withLangValue(description[lineIndex], lang, value)))
    }

    const handleAddProject = () =>
        changeCompany({ projects: [...company.projects, { title: localizedFrom(''), description: [localizedFrom('')], skills: [] }] })

    const renderText = (field: CompanyTextField) =>
        edit ? (
            <EditableText
                value={company[field][lang]}
                label={fillLabel(labels[field])}
                onCommit={(value) => changeCompany({ [field]: withLangValue(company[field], lang, value) })}
            />
        ) : (
            company[field][lang]
        )

    const renderProjectTitle = ({ title, site }: CompanyProject, index: number) => {
        const project = index + 1

        if (edit)
            return (
                <span className='inline-flex items-center gap-1.5 not-print:max-md:flex-wrap not-print:max-md:justify-self-start'>
                    <EditableText
                        value={title[lang]}
                        label={fillLabel(labels.project.title, { project })}
                        onCommit={(value) => changeProject(index, { title: withLangValue(title, lang, value) })}
                    />
                    <span className='inline-flex items-center gap-0.5 text-xs font-normal text-muted-foreground'>
                        <ExternalLink aria-hidden='true' className='size-3' />
                        <EditableText
                            value={site ?? ''}
                            label={fillLabel(labels.project.site, { project })}
                            onCommit={(value) => changeProject(index, { site: value || undefined })}
                        />
                    </span>
                </span>
            )
        if (!site) return <span className='not-print:max-md:justify-self-start'>{title[lang]}</span>

        return (
            <ExternalAnchor
                href={site}
                newTabHint={NEW_TAB_HINT[lang]}
                className='inline-flex items-center text-blue-950 hover:underline not-print:max-md:justify-self-start [&_svg]:size-3'>
                {title[lang]}
            </ExternalAnchor>
        )
    }

    return (
        <div data-slot='section' className='p-1.5'>
            <div className='flex items-center justify-between'>
                <h3 className='inline-flex items-center gap-1.5 text-base font-bold'>
                    {renderText('name')}
                    {edit?.onRemove ? <EditIconButton action='remove' label={fillLabel(labels.remove)} onClick={edit.onRemove} /> : null}
                </h3>
                <p className='text-sm'>{renderText('location')}</p>
            </div>
            <div className='flex items-center justify-between'>
                <h4 className='text-sm font-medium text-foreground/75'>{renderText('role')}</h4>
                <p className='text-xs'>{renderText('period')}</p>
            </div>
            {company.projects.map((project, projectIndex) => (
                <ul key={projectIndex} className='py-2 text-sm'>
                    <li className='ml-5 list-disc font-medium'>
                        <div
                            className={cn(
                                'inline-flex w-full items-center justify-between not-print:max-md:inline-grid',
                                edit ? 'not-print:max-md:grid-cols-1' : 'not-print:max-md:grid-cols-[minmax(min-content,1fr)_auto]',
                                (edit || project.site) && 'gap-0.5',
                            )}>
                            {renderProjectTitle(project, projectIndex)}
                            <div className='inline-flex items-center gap-1'>
                                <EditableItemList
                                    items={project.skills}
                                    variant='badge'
                                    labels={labels.skill}
                                    labelValues={{ ...companyValues, project: projectIndex + 1 }}
                                    edit={edit && { onItemsChange: (skills) => changeProject(projectIndex, { skills }) }}
                                />
                                {edit ? (
                                    <EditIconButton
                                        action='remove'
                                        label={fillLabel(labels.project.remove, { project: projectIndex + 1 })}
                                        onClick={() => changeCompany({ projects: company.projects.toSpliced(projectIndex, 1) })}
                                    />
                                ) : null}
                            </div>
                        </div>
                        <ul className='mt-1 font-normal'>
                            {project.description.map((line, lineIndex) => {
                                const lineValues = { project: projectIndex + 1, line: lineIndex + 1 }

                                return (
                                    <li key={lineIndex} className='ml-5 list-[circle]'>
                                        {edit ? (
                                            <span className='inline-flex items-center gap-1'>
                                                <EditableText
                                                    value={line[lang]}
                                                    label={fillLabel(labels.line.text, lineValues)}
                                                    onCommit={(value) => changeLine(projectIndex, lineIndex, value)}
                                                />
                                                <EditIconButton
                                                    action='remove'
                                                    label={fillLabel(labels.line.remove, lineValues)}
                                                    onClick={() => changeLines(projectIndex, project.description.toSpliced(lineIndex, 1))}
                                                />
                                            </span>
                                        ) : (
                                            line[lang]
                                        )}
                                    </li>
                                )
                            })}
                            {edit ? (
                                <li className='mt-0.5 ml-5 list-none'>
                                    <EditIconButton
                                        action='add'
                                        label={fillLabel(labels.line.add, { project: projectIndex + 1 })}
                                        onClick={() => changeLines(projectIndex, [...project.description, localizedFrom('')])}
                                    />
                                </li>
                            ) : null}
                        </ul>
                    </li>
                </ul>
            ))}
            {edit ? <EditIconButton action='add' label={fillLabel(labels.project.add)} onClick={handleAddProject} className='mt-1' /> : null}
        </div>
    )
}
