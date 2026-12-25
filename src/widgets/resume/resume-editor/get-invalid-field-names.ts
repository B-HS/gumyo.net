import type { ZodError } from 'zod'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import { RESUME_EDIT_LABELS } from '@widgets/resume/resume-content/resume-edit-labels.constant'

const { introduce, workExperience, personalProjects } = RESUME_EDIT_LABELS

const toPosition = (index: PropertyKey) => Number(index) + 1

const getFieldName = ([section, ...rest]: PropertyKey[]) => {
    if (section === 'workExperiences') {
        const [company, , project] = rest
        return formatLabel(workExperience.company.project.site, { company: toPosition(company), project: toPosition(project) })
    }
    if (section === 'personalProjects') return formatLabel(personalProjects.block.project.site, { project: toPosition(rest[1]) })

    const [field] = rest
    return field === 'email' || field === 'github' || field === 'blog' ? introduce[field] : null
}

export const getInvalidFieldNames = ({ issues }: ZodError<WebResumeData>) =>
    issues.map(({ path }) => getFieldName(path)).filter((name) => name !== null)
