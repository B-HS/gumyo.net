'use client'

import { useQuery } from '@tanstack/react-query'
import { Ellipsis, History, Plug, Settings2 } from 'lucide-react'
import { type FC, useState } from 'react'
import { z } from 'zod'
import {
    mailFoldersQueryOptions,
    ownMailAccountListQueryOptions,
    ownMailAccountQueryOptions,
    useTestMailAccount,
} from '@entities/gumyo/mail-account/mail-account.query'
import {
    isRemoteMailFolder,
    MAIL_ERROR_MESSAGE,
    type OwnMailAccount,
    type OwnMailAccountDetail as Account,
} from '@entities/gumyo/mail-account/mail-account.schema'
import { ownMailSyncLogListQueryOptions, useSyncMail } from '@entities/gumyo/mail-sync/mail-sync.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { createGmailConnectUrl } from '@features/gumyo/mail-account/mail-account-url'
import { MailTestResult } from '@features/gumyo/mail-account/mail-test-result'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useConnectResult } from '@shared/gumyo/hooks/use-connect-result'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { MailAccountDeleteDialog } from '@widgets/gumyo/mail-account-detail/mail-account-delete-dialog.client'
import { MailAccountMissing } from '@widgets/gumyo/mail-account-detail/mail-account-missing'
import { MailAccountOverview } from '@widgets/gumyo/mail-account-detail/mail-account-overview'
import { MailAccountSettingsForm } from '@widgets/gumyo/mail-account-detail/mail-account-settings-form.client'
import { MailConnectionDialog } from '@widgets/gumyo/mail-account-detail/mail-connection-dialog.client'
import { createOwnAccountLogQuery, createOwnSyncHref } from '@widgets/gumyo/mail-account-detail/own-mail-account-detail-query'
import { useOwnSyncStatus } from '@widgets/gumyo/mail-account-detail/use-own-sync-status'
import { OWN_MAIL_ACCOUNT_PATH } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { useRetryWait } from '@widgets/gumyo/mail-sync/use-retry-wait'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'

export type OwnMailAccountDetailProps = { accountId: number }

const WHOLE_LIST_SEARCH = 'page=1'
const WHOLE_LIST_SCHEMA = z.object({})
const CONNECT_RESULT = {
    successMessage: '메일 계정을 다시 연결했습니다.',
    errorMessageByCode: {
        ...MAIL_ERROR_MESSAGE,
        MAIL_OAUTH_STATE_INVALID: '연결 요청이 만료됐습니다.',
        MAIL_OAUTH_EXCHANGE_FAILED: 'Google 이 연결을 거절했습니다.',
        MAIL_OAUTH_ACCOUNT_TAKEN: '이미 다른 사용자가 연결한 메일 계정입니다.',
    },
} as const

const createServerText = (host: string, port: number, isEncrypted: boolean) => `${host}:${port}${isEncrypted ? '' : ' (TLS 끔)'}`

const createProperties = ({ id, createdAt, connection }: Account) => [
    ...(connection
        ? [
              { id: 'username', label: '사용자 이름', value: connection.username },
              { id: 'password', label: '비밀번호', value: connection.hasPassword ? '저장됨' : '없음' },
              { id: 'imap', label: '받는 서버', value: createServerText(connection.imapHost, connection.imapPort, connection.imapTls), isMono: true },
              {
                  id: 'smtp',
                  label: '보내는 서버',
                  value: createServerText(connection.smtpHost, connection.smtpPort, connection.smtpTls),
                  isMono: true,
              },
          ]
        : []),
    { id: 'created', label: '연결한 날', value: <Timestamp value={createdAt} format='date' /> },
    { id: 'id', label: 'ID', value: id, isMono: true },
]

/** Mail account of the signed in user. Give it the account ID as `key`, because what was typed and tested belongs to one account. */
export const OwnMailAccountDetail: FC<OwnMailAccountDetailProps> = ({ accountId }) => {
    const [bottomSlot, setBottomSlot] = useState<HTMLElement | null>(null)
    const [openDialog, setOpenDialog] = useState<'connection' | 'delete' | null>(null)

    const accountQuery = useQuery(ownMailAccountQueryOptions(accountId))
    const folders = useQuery(mailFoldersQueryOptions(accountId))
    const logs = useQuery(ownMailSyncLogListQueryOptions(createOwnAccountLogQuery(accountId)))
    const status = useOwnSyncStatus(accountId)
    const { mutate: syncMail, isPending: isSyncing } = useSyncMail()
    const { waitSeconds, startWait } = useRetryWait()
    const { mutate: testAccount, data: testResult, isPending: isTesting, reset: clearTest } = useTestMailAccount()
    const { listHref, ...neighbors } = useRecordNeighbors({
        recordId: accountId,
        listSearch: WHOLE_LIST_SEARCH,
        listPath: OWN_MAIL_ACCOUNT_PATH,
        schema: WHOLE_LIST_SCHEMA,
        createOptions: () => ownMailAccountListQueryOptions(),
        getId: ({ id }: OwnMailAccount) => id,
        createPath: (id) => `${OWN_MAIL_ACCOUNT_PATH}/${id}`,
    })

    useConnectResult(CONNECT_RESULT)

    const { data: account, error } = accountQuery

    if (isMissing(error)) return <MailAccountMissing listHref={listHref} />

    const lastSyncStatus = isSyncing ? 'running' : (status?.lastSyncStatus ?? account?.lastSyncStatus ?? null)
    const syncHref = createOwnSyncHref(accountId)

    const handleRetry = () => void accountQuery.refetch()

    const describeSync = ({ isActive }: Account) => {
        if (!isActive) return '사용 중지된 계정입니다.'
        if (waitSeconds > 0) return `${waitSeconds}초 뒤 다시 시도하세요.`
        return lastSyncStatus === 'running' ? '동기화 중입니다.' : undefined
    }

    const createConnectionItem = ({ provider }: Account): ActionMenuItem =>
        provider === 'gmail'
            ? {
                  key: 'reconnect',
                  label: '다시 연결',
                  icon: <Settings2 />,
                  onSelect: () => window.location.assign(createGmailConnectUrl(`${OWN_MAIL_ACCOUNT_PATH}/${accountId}`)),
              }
            : { key: 'connection', label: '연결 정보 바꾸기', icon: <Settings2 />, onSelect: () => setOpenDialog('connection') }

    const createMenuItems = (target: Account): ActionMenuItem[] => [
        createConnectionItem(target),
        { key: 'test', label: '연결 확인', icon: <Plug />, isDisabled: isTesting, onSelect: () => testAccount(accountId) },
        { key: 'sync-logs', label: '동기화 기록 보기', icon: <History />, href: syncHref },
    ]

    const renderDialogs = ({ id, email, provider, connection }: Account) => (
        <>
            {provider !== 'gmail' && connection ? (
                <MailConnectionDialog
                    accountId={id}
                    provider={provider}
                    target={{ email, connection }}
                    open={openDialog === 'connection'}
                    onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'connection' : null)}
                    onSaved={clearTest}
                />
            ) : null}
            <MailAccountDeleteDialog
                account={{ id, email }}
                messageCount={folders.data?.filter(isRemoteMailFolder).reduce((total, { messageCount }) => total + messageCount, 0)}
                listHref={listHref}
                open={openDialog === 'delete'}
                onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'delete' : null)}
            />
        </>
    )

    return (
        <PageFrame
            back={{ href: listHref, label: '메일 계정 목록' }}
            trail={<PageBarTrail label='현재 위치' items={[{ label: '메일 계정', href: listHref }, { label: account?.email ?? '메일 계정 상세' }]} />}
            end={
                <>
                    <NeighborNav {...neighbors} />
                    {account ? (
                        <ActionMenu
                            items={createMenuItems(account)}
                            trigger={
                                <BarIconButton label='더보기'>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                        />
                    ) : null}
                </>
            }
            bottom={<div ref={setBottomSlot} className='shrink-0 max-md:sticky max-md:bottom-0 max-md:z-20' />}>
            {account ? (
                <>
                    <MailAccountOverview
                        account={{ ...account, lastSyncStatus, lastSyncAt: status?.lastSyncAt ?? account.lastSyncAt }}
                        lastError={status?.errorMessage ?? null}
                        folders={{
                            items: folders.data,
                            hasFailed: folders.isError,
                            isRetrying: folders.isFetching,
                            onRetry: () => void folders.refetch(),
                        }}
                        logs={{ items: logs.data?.data, hasFailed: logs.isError, isRetrying: logs.isFetching, onRetry: () => void logs.refetch() }}
                        syncHref={syncHref}
                        properties={createProperties(account)}
                        actions={
                            <RecordActions
                                title='작업'
                                items={[
                                    {
                                        id: 'sync',
                                        label: '지금 동기화',
                                        description: describeSync(account),
                                        buttonLabel: isSyncing ? '동기화 중' : '시작',
                                        isBusy: isSyncing,
                                        isDisabled: !account.isActive || waitSeconds > 0,
                                        onAction: () => syncMail(accountId, { onError: startWait }),
                                    },
                                    {
                                        id: 'delete',
                                        label: '계정 삭제',
                                        buttonLabel: '삭제',
                                        isDestructive: true,
                                        onAction: () => setOpenDialog('delete'),
                                    },
                                ]}
                            />
                        }>
                        {isTesting || testResult ? (
                            <Section title='연결 확인' contentClassName='p-3.5'>
                                {isTesting || !testResult ? (
                                    <p role='status' className='text-xs text-muted-foreground'>
                                        메일 서버에 연결하는 중입니다.
                                    </p>
                                ) : (
                                    <MailTestResult result={testResult} />
                                )}
                            </Section>
                        ) : null}
                        <MailAccountSettingsForm account={account} bottomSlot={bottomSlot} />
                    </MailAccountOverview>
                    {renderDialogs(account)}
                </>
            ) : null}
            {!account && error ? (
                <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' isRetrying={accountQuery.isFetching} onRetry={handleRetry} />
            ) : null}
            {!account && !error ? <ListSkeleton label='불러오는 중' count={8} /> : null}
        </PageFrame>
    )
}
