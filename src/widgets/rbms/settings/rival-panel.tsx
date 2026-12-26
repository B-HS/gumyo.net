'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@sharpening/core/components/input'
import type { PlayerProfile } from '@entities/rbms/player/player.schema'
import { useSaveRivals } from '@entities/rbms/rival/rival.query'
import { rivalsQueryOptions } from '@entities/rbms/rival/rival.query-options'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link } from '@shared/i18n/navigation'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

type RivalPanelProps = { playerId: string }

const SKELETON_ROW_COUNT = 3

/** The server finds a player without regard to case. */
const isSameId = (id: string, otherId: string) => id.toLowerCase() === otherId.toLowerCase()

/** Saving replaces the whole list, so nothing can be added before the list has been read. */
export const RivalPanel: FC<RivalPanelProps> = ({ playerId }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [draft, setDraft] = useState('')

    const t = useTranslations('settings.rivalPanel')
    const tShared = useTranslations('pages.shared')
    const { data: rivals, isError, isFetching, refetch } = useQuery(rivalsQueryOptions(playerId))
    const save = useSaveRivals(playerId)
    const runSave = useSingleFlight()
    const removeButtonRef = useFocusHandoff(() => () => inputRef.current)

    const nextId = draft.trim()

    const commit = (nextIds: string[], message: string) =>
        runSave(() =>
            save.mutateAsync(nextIds, {
                onSuccess: (saved) => {
                    setDraft('')
                    const missingIds = nextIds.filter((id) => !saved.some((rival) => isSameId(rival.id, id)))
                    if (missingIds.length > 0) toast.warning(t('notFound', { ids: missingIds.join(', ') }))
                    else toast.success(message)
                },
            }),
        )

    const addRival = () => {
        if (!rivals) return
        if (rivals.some(({ id }) => isSameId(id, nextId))) {
            toast.warning(t('duplicate'))
            return
        }
        commit([...rivals.map(({ id }) => id), nextId], t('added'))
    }

    const removeRival = (rivalId: string) =>
        commit(
            (rivals ?? []).map(({ id }) => id).filter((id) => id !== rivalId),
            t('removed'),
        )

    const columns: DataTableColumn<PlayerProfile>[] = [
        {
            key: 'name',
            label: t('columnPlayer'),
            isFlexible: true,
            renderCell: ({ id, name }) => (
                <Link href={getPlayerPath(id)} className='hover:underline'>
                    {name}
                </Link>
            ),
        },
        { key: 'id', label: 'ID', width: 128, isMono: true, renderCell: ({ id }) => id },
        {
            key: 'total_plays',
            label: t('columnPlays'),
            width: 96,
            align: 'end',
            isMono: true,
            renderCell: ({ total_plays: plays }) => formatCount(plays),
        },
        {
            key: 'action',
            label: '',
            width: 72,
            align: 'end',
            renderCell: ({ id }) => {
                const isRemoving = save.isPending && !save.variables.includes(id)

                return (
                    <BusyButton
                        ref={removeButtonRef}
                        type='button'
                        variant='ghost'
                        isBusy={isRemoving}
                        disabled={save.isPending && !isRemoving}
                        onClick={() => removeRival(id)}>
                        {t('remove')}
                    </BusyButton>
                )
            },
        },
    ]

    const renderList = () => {
        if (!rivals && isError) return <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
        if (rivals?.length === 0) return <EmptyState size='section' title={t('emptyTitle')} />

        return (
            <DataTable
                label={rivals ? t('caption') : tShared('loading')}
                columns={columns}
                rows={rivals}
                getRowKey={({ id }) => id}
                skeletonRowCount={SKELETON_ROW_COUNT}
            />
        )
    }

    return (
        <Section title={t('title')} foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            <div className='flex items-center gap-2 border-b border-border p-3.5'>
                <Input
                    ref={inputRef}
                    aria-label={t('inputLabel')}
                    placeholder={t('inputPlaceholder')}
                    autoComplete='off'
                    value={draft}
                    onChange={({ target }) => setDraft(target.value)}
                />
                <BusyButton type='button' size='default' isBusy={save.isPending} disabled={!rivals || nextId === ''} onClick={addRival}>
                    {t('add')}
                </BusyButton>
            </div>
            {renderList()}
        </Section>
    )
}
