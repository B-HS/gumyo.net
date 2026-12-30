'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { RecordPending } from '@features/gumyo/record-detail/record-pending'
import { isNotFoundError } from '@shared/api/api-error'
import { OwnResumeForm } from '@widgets/gumyo/resume-editor/own-resume-form.client'

type OwnResumeEditorProps = {
    /** `null` when the address holds no number. */
    resumeId: number | null
    listHref: string
    /** Whether the site shows the web resumes of this user. */
    isSiteOwner: boolean
}

const NO_RESUME_ID = 0
const SKELETON_ROW_COUNT = 12

export const OwnResumeEditor: FC<OwnResumeEditorProps> = ({ resumeId, listHref, isSiteOwner }) => {
    const { data: resume, error, refetch } = useQuery({ ...resumeQueryOptions('own', resumeId ?? NO_RESUME_ID), enabled: resumeId !== null })

    if (resume) return <OwnResumeForm key={resume.id} resume={resume} listHref={listHref} isSiteOwner={isSiteOwner} />

    const renderNotice = () => {
        if (resumeId === null || isNotFoundError(error))
            return <RecordMissing title='이력서를 찾을 수 없습니다' listHref={listHref} listLabel='이력서 목록' headingTag='h2' />
        return <RecordPending error={error} errorTitle='이력서를 불러오지 못했습니다' onRetry={refetch} skeletonRowCount={SKELETON_ROW_COUNT} />
    }

    return (
        <PageFrame back={{ href: listHref, label: '이력서 목록' }} title='이력서'>
            {renderNotice()}
        </PageFrame>
    )
}
