import type { FC } from 'react'
import type { DashboardCourses } from '@entities/rbms/dashboard/dashboard.schema'
import { toPercent } from '@shared/lib/math'
import { RatioText } from '@shared/ui/ratio-text'

type CourseGroup = DashboardCourses['groups'][number]

export type CourseProgressListProps = {
    groups: readonly CourseGroup[]
    label: string
    describeGroup: (group: CourseGroup) => string
}

/** One row per course group: a bar of the courses played with the cleared ones filled darker, and the cleared count beside it. */
export const CourseProgressList: FC<CourseProgressListProps> = ({ groups, label, describeGroup }) => (
    <ul data-slot='course-progress-list' aria-label={label} className='flex flex-col gap-1.5'>
        {groups.map((group) => (
            <li key={group.id} className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_4rem] items-center gap-2 text-xs leading-normal'>
                <span title={group.group} className='truncate'>
                    {group.group}
                </span>
                <span role='img' aria-label={describeGroup(group)} className='relative h-2 min-w-0 bg-muted'>
                    <span
                        className='absolute inset-y-0 left-0 bg-muted-foreground/50'
                        style={{ width: `${toPercent(group.played, group.total)}%` }}
                    />
                    <span className='absolute inset-y-0 left-0 bg-primary' style={{ width: `${toPercent(group.cleared, group.total)}%` }} />
                </span>
                <RatioText value={group.cleared} total={group.total} className='text-end' />
            </li>
        ))}
    </ul>
)
