import type { Project } from '@entities/portfolio/project/project.schema'

/** Formats the period of a project. A project without a start has no period, even when its end is known. */
export const getProjectPeriod = ({ since, until, ongoing = false }: Pick<Project, 'since' | 'until' | 'ongoing'>, ongoingLabel: string) => {
    if (since === undefined) return null

    const end = until ?? (ongoing ? ongoingLabel : undefined)
    return end === undefined ? since : `${since} ~ ${end}`
}
