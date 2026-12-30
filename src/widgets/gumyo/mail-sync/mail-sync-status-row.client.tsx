'use client'

import { useQuery } from '@tanstack/react-query'
import { History, Pause, RefreshCw } from 'lucide-react'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@sharpening/core/lib/cn'
import { mailFoldersQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import { useSyncMail } from '@entities/gumyo/mail-sync/mail-sync.query'
import type { MailboxSyncStatus } from '@entities/mailbox/mailbox-sync.schema'
import { isRemoteMailboxFolder, type MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { MailAccountStatus } from '@features/gumyo/mail-account/mail-account-status'
import { isApiError } from '@shared/api/api-error'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { BarButton } from '@shared/ui/bar-button'
import { formatCount } from '@shared/ui/format-count'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ListRow } from '@shared/ui/list-row'
import { OptionSelect } from '@shared/ui/option-select'
import { Timestamp } from '@shared/ui/timestamp'
import { OWN_MAIL_ACCOUNT_PATH } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { useMailHistorySync } from '@widgets/gumyo/mail-sync/use-mail-history-sync'
import { useRetryWait } from '@widgets/gumyo/mail-sync/use-retry-wait'

type MailSyncStatusRowProps = {
    account: MailboxAccount
    /** `undefined` until it has arrived. */
    status: MailboxSyncStatus | undefined
}

const INBOX_LABEL = '받은편지함'

const getHistoryErrorMessage = (error: unknown) => {
    const reason = isApiError(error) && error.code === 'MAIL_PROVIDER_ERROR' ? ` ${error.message}` : ''
    return getConsoleErrorMessage(error, '지난 메일을 받지 못했습니다.', {
        ...MAIL_ERROR_MESSAGE,
        MAIL_FOLDER_NOT_FOUND: '메일 서버에 없는 폴더입니다. 다른 폴더를 고르세요.',
        MAIL_PROVIDER_ERROR: `메일 서버에서 지난 메일을 받지 못했습니다.${reason}`,
    })
}

/** One own account with what is being fetched for it. A synchronization that was started elsewhere shows in the badge only, and the hub answers that it is running. */
export const MailSyncStatusRow: FC<MailSyncStatusRowProps> = ({ account, status }) => {
    const { id, email, isActive } = account

    const [historyError, setHistoryError] = useState<string | null>(null)
    const [chosenFolderId, setChosenFolderId] = useState<number>()

    const { data: folders = [], isLoadingError: hasFolderError } = useQuery({
        ...mailFoldersQueryOptions(id),
        select: (items) => items.filter(isRemoteMailboxFolder),
    })
    const { mutate: syncMail, isPending: isSyncing } = useSyncMail()
    const syncWait = useRetryWait()
    const historyWait = useRetryWait()

    const getFolderName = (folderId?: number) => folders.find((folder) => folder.id === folderId)?.name ?? INBOX_LABEL

    const handleHistoryFail = (error: unknown) => {
        historyWait.startWait(error)
        setHistoryError(getHistoryErrorMessage(error))
    }

    const pausedFolderId = status?.hasMore ? (status.folderId ?? undefined) : undefined
    const history = useMailHistorySync({
        accountId: id,
        interruptedFolderId: isActive && status?.historicalSync === null ? pausedFolderId : undefined,
        onComplete: (folderId) => toast.success(`${email} 의 ${getFolderName(folderId)} 지난 메일을 모두 받았습니다.`),
        onFail: handleHistoryFail,
    })

    const { progress } = history
    const lastSyncAt = status?.lastSyncAt ?? account.lastSyncAt
    const lastSyncStatus = isSyncing ? 'running' : (status?.lastSyncStatus ?? account.lastSyncStatus)
    const isFetchedElsewhere = !history.isBusy && status?.historicalSync?.status === 'running'
    const inbox = folders.find(({ type }) => type === 'inbox') ?? folders[0]
    const folderId = chosenFolderId ?? history.folderId ?? pausedFolderId ?? inbox?.id
    const canResume = folderId !== undefined && (folderId === pausedFolderId || history.hasPosition(folderId))
    const historyFolderName = getFolderName(history.folderId)
    const waitSeconds = Math.max(syncWait.waitSeconds, historyWait.waitSeconds)
    const hasFailed = history.state === 'failed' && historyError !== null && waitSeconds === 0

    const handleSync = () => syncMail(id, { onError: syncWait.startWait })

    const handleHistoryStart = () => {
        setHistoryError(null)
        void history.start(folderId)
    }

    const renderDescription = () => {
        if (history.state === 'stopping') return '받던 만큼만 받고 멈춥니다.'
        if (history.state === 'running' && progress === null) return `${historyFolderName} 지난 메일을 받는 중입니다.`
        if (history.state === 'running' && progress) {
            const total = progress.total ? ` / ${formatCount(progress.total)}` : ''
            return `${historyFolderName} 지난 메일 ${formatCount(progress.synced)}${total}통을 받았습니다.`
        }
        if (waitSeconds > 0) return `요청이 많습니다. ${formatCount(waitSeconds)}초 뒤 다시 시도하세요.`
        if (hasFailed)
            return (
                <span role='alert' className='text-destructive'>
                    {historyError}
                </span>
            )
        if (history.state === 'stopped' && progress) return `${historyFolderName} 지난 메일 ${formatCount(progress.synced)}통을 받고 멈췄습니다.`
        if (!isActive) return '계정을 다시 켜면 동기화할 수 있습니다.'
        if (isFetchedElsewhere) return '다른 곳에서 지난 메일을 받는 중입니다.'
        if (hasFolderError) return '폴더 목록을 불러오지 못했습니다. 지난 메일은 받은편지함만 받을 수 있습니다.'
        return lastSyncAt ? <Timestamp value={lastSyncAt} titlePrefix='마지막 동기화' /> : '아직 동기화하지 않았습니다.'
    }

    const renderHistoryButton = () => {
        if (history.isBusy)
            return (
                <BarButton
                    label={history.state === 'stopping' ? '멈추는 중' : '멈추기'}
                    icon={<Pause />}
                    isBusy={history.state === 'stopping'}
                    isCollapsible
                    aria-label={`${email} 지난 메일 받기 멈추기`}
                    onClick={history.stop}
                    className='sm:w-36'
                />
            )

        const label = canResume ? '이어서 받기' : '지난 메일 가져오기'
        return (
            <BarButton
                label={label}
                icon={<History />}
                isCollapsible
                disabled={!isActive}
                isBlocked={historyWait.waitSeconds > 0 || isFetchedElsewhere}
                aria-label={`${email} ${canResume ? '지난 메일 이어서 받기' : label}`}
                onClick={handleHistoryStart}
                className='sm:w-36'
            />
        )
    }

    return (
        <ListRow
            title={email}
            href={`${OWN_MAIL_ACCOUNT_PATH}/${id}`}
            prefetch={false}
            description={renderDescription()}
            isWrapped={hasFailed || hasFolderError || history.state !== 'idle'}
            trailing={
                <>
                    {history.isBusy && progress?.total ? (
                        <LabeledProgress
                            layout='inline'
                            label={`${email} 지난 메일 진행률`}
                            value={progress.synced}
                            max={progress.total}
                            className='me-2 max-sm:hidden'
                        />
                    ) : null}
                    <span className='flex pe-3.5'>
                        <MailAccountStatus isActive={isActive} lastSyncStatus={lastSyncStatus} />
                    </span>
                </>
            }
            action={
                <>
                    <BarButton
                        label={isSyncing ? '동기화 중' : '지금 동기화'}
                        icon={<RefreshCw />}
                        isBusy={isSyncing}
                        isCollapsible
                        disabled={!isActive}
                        isBlocked={syncWait.waitSeconds > 0}
                        aria-label={`${email} 지금 동기화`}
                        onClick={handleSync}
                        className='sm:w-28'
                    />
                    <OptionSelect
                        variant='bar'
                        aria-label={`${email} 지난 메일을 받을 폴더`}
                        placeholder={folders.length === 0 ? INBOX_LABEL : undefined}
                        options={folders.map((folder) => ({ value: folder.id.toString(), label: folder.name }))}
                        value={folderId?.toString() ?? ''}
                        disabled={!isActive || history.isBusy || folders.length === 0}
                        onValueChange={(value) => setChosenFolderId(Number(value))}
                        className={cn('w-23 border-s border-e-0 sm:w-32', history.isBusy && 'max-sm:hidden')}
                    />
                    {renderHistoryButton()}
                </>
            }
        />
    )
}
