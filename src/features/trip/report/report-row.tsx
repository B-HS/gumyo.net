'use client'

import { Ban, CircleSlash, Ellipsis, EyeOff, LockOpen, RotateCcw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { ReportView } from '@entities/trip/community/community.type'
import { PostAuthorName } from '@features/trip/post-author/post-author-name'
import { getReportTargetLabel } from '@features/trip/report/get-report-target-label'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BusyButton } from '@shared/ui/busy-button'
import { listNearControls } from '@shared/ui/list-near-controls'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type ReportRowProps = {
    report: ReportView
    /** The report is being dismissed. */
    isBusy: boolean
    /** The reported post is being restored. */
    isRestoring: boolean
    /** Another report is being handled. */
    isLocked: boolean
    onOpen: () => void
    onDismiss: () => void
    onHide: () => void
    onRestore: () => void
    onSuspend: () => void
    onUnban: () => void
}

const MENU_SELECTOR = '[data-slot=report-menu]'
const ACTION_CLASS = 'max-sm:hidden'

/**
 * Report as a 56px row that opens its details. Dismiss and hide are buttons from 640px, and the menu has every action at any width.
 * A deleted post has restore in place of hide.
 * When the row goes away, the keyboard focus moves to the nearest row, or to the section around the list.
 */
export const ReportRow: FC<ReportRowProps> = ({
    report,
    isBusy,
    isRestoring,
    isLocked,
    onOpen,
    onDismiss,
    onHide,
    onRestore,
    onSuspend,
    onUnban,
}) => {
    const t = useTranslations()
    const { kind, reason, memo, reporter, targetState, createdAt } = report
    const targetLabel = getReportTargetLabel(t, report)
    const hasAccount = targetState !== 'withdrawn' && targetState !== 'missing'
    const isDisabled = isBusy || isRestoring || isLocked
    const targetAction =
        kind === 'post' && targetState === 'deleted'
            ? { key: 'restore', label: t('community.moderation.restore'), icon: <RotateCcw />, onSelect: onRestore }
            : { key: 'hide', label: t('community.admin.hide'), icon: <EyeOff />, onSelect: onHide }

    const actionsRef = useFocusHandoff((leaving) => {
        const menu = leaving.querySelector<HTMLElement>(MENU_SELECTOR)
        const nearMenus = menu ? listNearControls(menu, MENU_SELECTOR) : []
        const section = leaving.closest('section')
        return () => nearMenus.find(({ isConnected }) => isConnected) ?? section
    })

    const items: ActionMenuItem[] = [
        { key: 'dismiss', label: t('community.moderation.dismiss'), icon: <CircleSlash />, isDisabled, onSelect: onDismiss },
        ...(kind === 'user' ? [] : [{ ...targetAction, isDisabled }]),
        ...(kind === 'user' && hasAccount
            ? [{ key: 'unban', label: t('community.moderation.unban'), icon: <LockOpen />, isDisabled, onSelect: onUnban }]
            : []),
        ...(hasAccount
            ? [{ key: 'suspend', label: t('community.admin.suspend'), icon: <Ban />, isDestructive: true, isDisabled, onSelect: onSuspend }]
            : []),
    ]

    return (
        <ListRow
            onClick={onOpen}
            linkTitle={targetLabel}
            title={
                <span className='flex min-w-0 items-center gap-1.5'>
                    <Badge variant='secondary' className='shrink-0'>
                        {t(`community.report.kinds.${kind}`)}
                    </Badge>
                    <Badge variant='outline' className='shrink-0'>
                        {t(`community.report.reasons.${reason}`)}
                    </Badge>
                    <span className='min-w-0 truncate'>{targetLabel}</span>
                </span>
            }
            description={
                <span className='flex min-w-0 items-center gap-2'>
                    {memo ? <span className='min-w-0 truncate'>{memo}</span> : null}
                    <span className='max-w-32 shrink-0 truncate'>
                        <span className='max-sm:sr-only'>{t('community.moderation.reporter')} </span>
                        <PostAuthorName author={reporter} />
                    </span>
                    <Timestamp value={createdAt} />
                </span>
            }
            action={
                <div ref={actionsRef} className='flex items-center gap-1.5 ps-3.5'>
                    <BusyButton
                        type='button'
                        variant='outline'
                        isBusy={isBusy}
                        disabled={isRestoring || isLocked}
                        aria-label={`${t('community.moderation.dismiss')}: ${targetLabel}`}
                        className={ACTION_CLASS}
                        onClick={onDismiss}>
                        {t('community.moderation.dismiss')}
                    </BusyButton>
                    {kind === 'user' ? null : (
                        <BusyButton
                            type='button'
                            variant='outline'
                            isBusy={isRestoring}
                            disabled={isBusy || isLocked}
                            aria-label={`${targetAction.label}: ${targetLabel}`}
                            className={ACTION_CLASS}
                            onClick={targetAction.onSelect}>
                            {targetAction.label}
                        </BusyButton>
                    )}
                    <ActionMenu
                        contentClassName='min-w-40'
                        items={items}
                        trigger={
                            <BusyButton
                                type='button'
                                variant='ghost'
                                size='bar-icon'
                                data-slot='report-menu'
                                isBusy={isBusy || isRestoring}
                                aria-label={`${t('community.admin.manage')}: ${targetLabel}`}
                                icon={<Ellipsis aria-hidden='true' />}
                            />
                        }
                    />
                </div>
            }
        />
    )
}
