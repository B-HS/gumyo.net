'use client'

import { useQuery } from '@tanstack/react-query'
import { Ellipsis, History, PencilLine, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useId, useState } from 'react'
import { getPageHref } from '@entities/memo/page/page-href'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listVersionsUpTo } from '@entities/memo/history/history-list'
import { memoAuthorsQueryOptions } from '@features/memo/body-compare/authors.query'
import { memoComparisonQueryOptions } from '@features/memo/body-compare/comparison.query'
import { BodyNotice } from '@features/memo/body-notice/body-notice'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useMemoHistory } from '@features/memo/version-commands/use-memo-history'
import { useVersionCommands } from '@features/memo/version-commands/use-version-commands'
import { useVersionName } from '@features/memo/version-commands/use-version-name'
import { formatLocalDate, formatLocalDateTime } from '@shared/lib/date'
import { createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton, type BarButtonProps } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { SectionBar } from '@shared/ui/section-bar'
import { SwitchField } from '@shared/ui/switch-field'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type VersionPaneProps = { page: MemoPage; view: MemoListView; versionId: string; onDialogOpen: (dialog: MemoDialog) => void }

const TIME_LENGTH = 5
const SKELETON_COUNT = 4

const BodyAuthors = dynamic(() => import('@features/memo/body-compare/body-authors').then((module) => module.BodyAuthors), { ssr: false })
const BodyComparison = dynamic(() => import('@features/memo/body-compare/body-comparison').then((module) => module.BodyComparison), { ssr: false })

/** The time alone when both are of the same day. */
const formatBeside = (time: string, other: string) =>
    formatLocalDate(time) === formatLocalDate(other) ? formatLocalDateTime(time).slice(-TIME_LENGTH) : formatLocalDateTime(time)

/** An earlier state of a memo beside its history, with what it changed in the one before. */
export const VersionPane: FC<VersionPaneProps> = ({ page, view, versionId, onDialogOpen }) => {
    const switchId = useId()
    const [isChangedOnly, setIsChangedOnly] = useState(false)
    const [showsAuthors, setShowsAuthors] = useState(false)
    const [isRestoring, setIsRestoring] = useState(false)

    const t = useTranslations('memo')
    const getName = usePageName()
    const getVersionName = useVersionName()
    const { entries, version, earlier, isIncomplete, isPending, isError, refetch } = useMemoHistory(page.id, versionId)
    const { restore } = useVersionCommands(page.id)
    const comparison = useQuery({
        ...memoComparisonQueryOptions(page.id, versionId, earlier?.id ?? null),
        enabled: version !== undefined && !isIncomplete,
    })
    const { data } = comparison
    const authors = useQuery({
        ...memoAuthorsQueryOptions(page.id, listVersionsUpTo(entries, versionId)),
        enabled: showsAuthors && version !== undefined,
    })
    /** The versions of a memo that only one person has are all theirs. */
    const hasAuthors = new Set(entries.flatMap((entry) => (entry.type === 'version' ? (entry.userName ?? []) : []))).size > 1

    const listHref = createPageHref(page.id, view, '')
    const memoHref = getPageHref(page, view)

    const handleRestore = async () => {
        setIsRestoring(true)
        const isRestored = await restore(versionId)
        setIsRestoring(false)
        if (isRestored) openHref(memoHref)
    }

    const getChanges = () => {
        if (!data || earlier === undefined) return undefined
        const { addedLines, removedLines, formerTitle } = data
        if (addedLines + removedLines > 0) return t('versionChanges', { added: addedLines, removed: removedLines })
        return t(formerTitle === null ? 'versionUnchanged' : 'versionTitleChanged')
    }

    const renderAuthorsSwitch = (place: string, className: string) =>
        hasAuthors ? (
            <SwitchField
                id={`${switchId}-authors-${place}`}
                label={<span className='text-2xs font-normal text-muted-foreground'>{t('versionAuthors')}</span>}
                checked={showsAuthors}
                onCheckedChange={setShowsAuthors}
                fieldClassName={className}
            />
        ) : null

    const renderSwitch = (place: string, className: string) =>
        !showsAuthors && data && data.addedLines + data.removedLines > 0 ? (
            <SwitchField
                id={`${switchId}-${place}`}
                label={<span className='text-2xs font-normal text-muted-foreground'>{t('versionChangedOnly')}</span>}
                checked={isChangedOnly}
                onCheckedChange={setIsChangedOnly}
                fieldClassName={className}
            />
        ) : null

    const restoreProps = {
        tone: 'primary',
        line: 'none',
        label: t('versionRestore'),
        icon: <RotateCcw />,
        isBusy: isRestoring,
        disabled: version === undefined,
        onClick: () => void handleRestore(),
    } as const satisfies BarButtonProps

    const renderBody = () => {
        if (version === undefined && !isPending && !isIncomplete && !isError)
            return <EmptyState title={t('versionUnknownTitle')} description={t('versionUnknownDescription')} icon={<History />} />
        if (isError || comparison.isError)
            return (
                <LoadError
                    title={t('historyFailed')}
                    description={t('historyFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => (isError ? refetch() : comparison.refetch())}
                />
            )
        if (showsAuthors && authors.isError)
            return (
                <LoadError
                    title={t('historyFailed')}
                    description={t('historyFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => authors.refetch()}
                />
            )
        if (data === null || (showsAuthors && authors.data === null)) return <BodyNotice text={t('bodyOutdated')} />
        if (data === undefined || (showsAuthors && authors.data === undefined))
            return <ListSkeleton label={t('versionLabel')} count={SKELETON_COUNT} />

        return (
            <article className='mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6 md:px-8 md:py-8'>
                <header className='flex flex-col gap-2'>
                    {data.formerTitle === null ? null : (
                        <p className='text-sm leading-6 wrap-anywhere text-muted-foreground line-through'>{data.formerTitle || t('nameless')}</p>
                    )}
                    <h1 className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere md:text-2xl'>{data.title || t('nameless')}</h1>
                </header>
                {showsAuthors && authors.data != null ? (
                    <BodyAuthors key={versionId} authored={authors.data} label={t('versionLabel')} />
                ) : (
                    <BodyComparison key={`${versionId} ${earlier?.id}`} comparison={data} label={t('versionLabel')} isChangedOnly={isChangedOnly} />
                )}
            </article>
        )
    }

    return (
        <MemoPane
            label={t('versionLabel')}
            scrollKey={versionId}
            lead={
                <div className='flex shrink-0 items-stretch min-[53rem]:hidden'>
                    <PageBarBack variant='icon' href={listHref} label={t('historyBack')} linkComponent={MemoLink} />
                </div>
            }
            trail={
                <PageBarTrail
                    label={t('versionLabel')}
                    items={[
                        { label: getName(page), href: memoHref },
                        { label: version === undefined ? '' : formatBeside(version.createdAt, new Date().toISOString()) },
                    ]}
                    linkComponent={MemoLink}
                    className='max-md:flex'
                />
            }
            end={
                <>
                    {renderAuthorsSwitch('bar', 'gap-2 px-3.5 max-md:hidden')}
                    {renderSwitch('bar', 'gap-2 px-3.5 max-md:hidden')}
                    {version === undefined ? null : (
                        <ActionMenu
                            trigger={
                                <BarIconButton isWide label={t('versionActions')}>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                            items={[
                                {
                                    key: 'rename',
                                    label: t('versionRename'),
                                    icon: <PencilLine />,
                                    onSelect: () => onDialogOpen({ type: 'rename-version', pageId: page.id, version }),
                                },
                                {
                                    key: 'remove',
                                    label: t('versionRemove'),
                                    icon: <Trash2 />,
                                    isDestructive: true,
                                    onSelect: () => onDialogOpen({ type: 'remove-version', pageId: page.id, version, nextHref: listHref }),
                                },
                            ]}
                        />
                    )}
                    <BarButton {...restoreProps} className='max-md:hidden' />
                </>
            }
            toolbar={
                version === undefined ? null : (
                    <SectionBar
                        headingTag='p'
                        title={
                            earlier === undefined || showsAuthors
                                ? getVersionName(version)
                                : t('versionCompared', { time: formatBeside(earlier.createdAt, version.createdAt) })
                        }
                        description={showsAuthors ? undefined : getChanges()}
                        isDescriptionKept
                        end={
                            <>
                                {renderAuthorsSwitch('phone', 'gap-2 px-3.5 md:hidden')}
                                {renderSwitch('phone', 'gap-2 px-3.5 md:hidden')}
                            </>
                        }
                    />
                )
            }
            status={<p className='truncate text-2xs leading-normal text-muted-foreground'>{t('versionRestoreHint')}</p>}
            actions={<BarButton {...restoreProps} className='md:hidden' />}>
            {renderBody()}
        </MemoPane>
    )
}
