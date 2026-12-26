'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { useRegisterClientBuild } from '@entities/rbms/client-build/client-build.query'
import { clientBuildsQueryOptions } from '@entities/rbms/client-build/client-build.query-options'
import type { ClientBuild, ClientBuildInput } from '@entities/rbms/client-build/client-build.schema'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link } from '@shared/i18n/navigation'
import { SETTINGS_PATH } from '@shared/rbms/constants/route'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { formatHash } from '@shared/rbms/lib/format'
import { BarButton } from '@shared/ui/bar-button'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { BuildRegisterForm } from '@widgets/rbms/admin/build-register-form'

const MISSING = '—'

export const BuildListPanel: FC = () => {
    const sha256InputRef = useRef<HTMLInputElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const [isRegisterOpen, setIsRegisterOpen] = useState(false)

    const t = useTranslations('browse.admin.builds')
    const tRoute = useTranslations('pages.route.adminBuilds')
    const { data: builds, isError, isFetching, refetch } = useQuery(clientBuildsQueryOptions())
    const registerBuild = useRegisterClientBuild()
    const changeTrust = useRegisterClientBuild()
    const runChangeTrust = useSingleFlight()

    const submitBuild = async (input: ClientBuildInput) => {
        await registerBuild.mutateAsync(input)
        toast.success(t('registered'))
        return true
    }

    const toggleTrusted = (build: ClientBuild) =>
        runChangeTrust(() =>
            changeTrust.mutateAsync(
                { ...build, trusted: !build.trusted },
                { onSuccess: () => toast.success(t(build.trusted ? 'markedUntrusted' : 'markedTrusted')) },
            ),
        )

    const columns: DataTableColumn<ClientBuild>[] = [
        { key: 'sha256', label: 'sha256', width: 128, isMono: true, renderCell: ({ sha256 }) => formatHash(sha256) },
        { key: 'version', label: t('version'), isFlexible: true, renderCell: ({ version }) => version },
        { key: 'platform', label: t('platform'), width: 160, renderCell: ({ platform }) => platform },
        { key: 'channel', label: t('channel'), width: 96, renderCell: ({ channel }) => <Badge variant='outline'>{channel}</Badge> },
        { key: 'trusted', label: t('trust'), width: 80, renderCell: ({ trusted }) => (trusted ? 'trusted' : 'untrusted') },
        { key: 'note', label: t('note'), width: 160, renderCell: ({ note }) => note || MISSING },
        {
            key: 'released_at',
            label: t('releasedAt'),
            width: 144,
            align: 'end',
            renderCell: ({ released_at: releasedAt }) => (releasedAt === 0 ? MISSING : <EpochTime value={releasedAt} />),
        },
        {
            key: 'action',
            label: '',
            width: 104,
            align: 'end',
            renderCell: (build) => (
                <BusyButton
                    type='button'
                    variant='ghost'
                    isBusy={changeTrust.isPending && changeTrust.variables.sha256 === build.sha256}
                    onClick={() => toggleTrusted(build)}>
                    {t(build.trusted ? 'revokeTrust' : 'grantTrust')}
                </BusyButton>
            ),
        },
    ]

    const renderList = () => {
        if (!builds && isError) return <RbmsLoadError title={t('loadError')} isRetrying={isFetching} nextFocusRef={contentRef} onRetry={refetch} />
        if (builds?.length === 0) return <EmptyState size='section' title={t('empty')} />

        return (
            <DataTable
                label={builds ? t('title') : tRoute('loading')}
                columns={columns}
                rows={builds}
                getRowKey={({ sha256 }) => sha256}
                isRowMuted={({ trusted }) => !trusted}
            />
        )
    }

    return (
        <Section
            title={t('title')}
            end={
                <>
                    <BarButton label={t('toSettings')} href={SETTINGS_PATH} linkComponent={Link} />
                    <BarButton label={t('register')} onClick={() => setIsRegisterOpen(true)} />
                </>
            }
            foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-col focus-visible:-outline-offset-1'>
                {renderList()}
            </div>
            <SubmitDialog
                slot='build-register-dialog'
                open={isRegisterOpen}
                title={t('dialogTitle')}
                description={t('dialogDescription')}
                initialFocusRef={sha256InputRef}
                onOpenChange={setIsRegisterOpen}>
                {({ isPending, submit }) => (
                    <BuildRegisterForm inputRef={sha256InputRef} isPending={isPending} onSubmit={(input) => submit(submitBuild(input))} />
                )}
            </SubmitDialog>
        </Section>
    )
}
