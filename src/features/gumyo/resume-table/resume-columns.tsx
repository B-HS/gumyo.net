import Link from 'next/link'
import type { OwnResumeSummary } from '@entities/gumyo/resume-document/resume-document.schema'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { RESUME_TYPE_LABEL, SHOWN_ON_SITE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { RESUME_VISIBILITY_LABEL } from '@features/gumyo/resume-label/resume-visibility-label.constant'
import { ShownOnSiteBadge } from '@features/gumyo/resume-label/shown-on-site-badge'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { Timestamp } from '@shared/ui/timestamp'

/** Columns that the resumes of the visitor and of every user share. */
export const RESUME_COLUMN = {
    type: { key: 'type', label: '종류', render: ({ type }) => RESUME_TYPE_LABEL[type] },
    visibility: {
        key: 'visibility',
        label: '공개',
        isPriority: true,
        render: ({ isPublic }) => (
            <StatusBadge
                tone={isPublic ? 'success' : 'neutral'}
                label={isPublic ? RESUME_VISIBILITY_LABEL.PUBLIC : RESUME_VISIBILITY_LABEL.PRIVATE}
            />
        ),
    },
    shownOnSite: {
        key: 'shownOnSite',
        label: SHOWN_ON_SITE_LABEL,
        render: ({ isShownOnSite }) => (isShownOnSite ? <ShownOnSiteBadge /> : null),
    },
    createdAt: { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
    updatedAt: { key: 'updatedAt', label: '고친 날', render: ({ updatedAt }) => <Timestamp value={updatedAt} format='date' /> },
} as const satisfies Record<string, ResourceTableColumn<OwnResumeSummary>>

/** Column of the title, which opens the resume. */
export const createResumeTitleColumn = <Row extends OwnResumeSummary>(getHref: (resume: Row) => string): ResourceTableColumn<Row> => ({
    key: 'title',
    label: '제목',
    isPriority: true,
    render: (resume) => (
        <Link
            href={getHref(resume)}
            title={resume.title}
            prefetch={false}
            className='block max-w-40 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-80'>
            {resume.title}
        </Link>
    ),
})
