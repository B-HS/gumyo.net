'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useState, type FC, type MouseEvent } from 'react'
import { useBlockUser, useSubmitReport, useUnblockUser } from '@/entities/community/community.query'
import { ReportDialog, type ReportFormValues } from '@/features/community/report-dialog'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'
import { CellButton } from '@/shared/ui/cell-button'

export type ProfileModerationWidgetProps = {
    userId: string
    isBlocked: boolean
}

export const ProfileModerationWidget: FC<ProfileModerationWidgetProps> = ({ userId, isBlocked }) => {
    const t = useTranslations('community.moderation')
    const BLOCK_TITLE = t('blockTitle')
    const BLOCK_DESCRIPTION = t('blockDescription')
    const CANCEL_LABEL = t('cancel')
    const BLOCKING_LABEL = t('blocking')
    const [isBlockOpen, setIsBlockOpen] = useState(false)
    const [isReportOpen, setIsReportOpen] = useState(false)
    const router = useRouter()
    const blockUser = useBlockUser()
    const unblockUser = useUnblockUser()
    const submitReport = useSubmitReport()

    const handleBlock = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault()
        blockUser.mutate(userId, {
            onSuccess: () => {
                setIsBlockOpen(false)
                router.refresh()
            },
        })
    }

    const handleReport = (values: ReportFormValues) => {
        submitReport.mutate({ kind: 'user', targetId: userId, ...values }, { onSuccess: () => setIsReportOpen(false) })
    }

    return (
        <>
            <div className='flex flex-wrap items-stretch gap-px bg-seam'>
                {isBlocked ? (
                    <CellButton
                        type='button'
                        disabled={unblockUser.isPending}
                        onClick={() => unblockUser.mutate(userId, { onSuccess: () => router.refresh() })}>
                        {t('unblock')}
                    </CellButton>
                ) : (
                    <CellButton type='button' onClick={() => setIsBlockOpen(true)}>
                        {t('block')}
                    </CellButton>
                )}
                <CellButton type='button' onClick={() => setIsReportOpen(true)}>
                    {t('report')}
                </CellButton>
                <div aria-hidden className='min-w-0 flex-1 bg-background' />
            </div>
            <AlertDialog open={isBlockOpen} onOpenChange={setIsBlockOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{BLOCK_TITLE}</AlertDialogTitle>
                        <AlertDialogDescription>{BLOCK_DESCRIPTION}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={blockUser.isPending}>{CANCEL_LABEL}</AlertDialogCancel>
                        <AlertDialogAction disabled={blockUser.isPending} onClick={handleBlock}>
                            {blockUser.isPending ? BLOCKING_LABEL : t('block')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <ReportDialog open={isReportOpen} isPending={submitReport.isPending} onClose={() => setIsReportOpen(false)} onSubmit={handleReport} />
        </>
    )
}
