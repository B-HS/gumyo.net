'use client'

import { useQuery } from '@tanstack/react-query'
import { CirclePlay, Ellipsis, Pencil, Plus, Trash2, Zap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Switch } from '@sharpening/core/components/switch'
import { canEdit } from '@entities/memo/access/page-rights'
import { automationsQueryOptions } from '@entities/memo/automation/automation.query'
import type { Automation } from '@entities/memo/automation/automation.schema'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase } from '@entities/memo/page/page-tree'
import { useAutomationCommands } from '@features/memo/automation/use-automation-commands'
import { useAutomationText } from '@features/memo/automation/use-automation-text'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { ActionMenu } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AutomationsDialogProps = {
    /** The database, or the memo whose text has buttons. */
    page: MemoPage
    onOpenChange: (isOpen: boolean) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

type AutomationRowProps = { automation: Automation; isEditable: boolean; onEdit: () => void; onRemove: () => void }

const SKELETON_COUNT = 3
const SEPARATOR = ' · '

const isStopped = ({ isActive, failure }: Automation) => !isActive && failure !== null

const AutomationRow: FC<AutomationRowProps> = ({ automation, isEditable, onEdit, onRemove }) => {
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo.automation')
    const { change } = useAutomationCommands()
    const { writeTrigger, writeActions, writeFailure } = useAutomationText()

    const { id, name, trigger, sourceId, isActive } = automation
    const isButton = trigger.type === 'button'
    const Icon = isButton ? CirclePlay : Zap

    const setActive = async (next: boolean) => {
        setIsPending(true)
        await change(id, { isActive: next })
        setIsPending(false)
    }

    return (
        <li data-slot='automation-row' className='flex flex-col border-b border-border'>
            <div className='flex min-h-12 items-center gap-2 py-2 ps-4 pe-2'>
                <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='truncate text-xs leading-normal font-medium'>{name}</span>
                    <span className='truncate text-2xs leading-normal text-muted-foreground'>
                        {[writeTrigger(trigger, sourceId), writeActions(automation)].join(SEPARATOR)}
                    </span>
                </div>
                {isButton ? null : (
                    <Switch
                        aria-label={t('active', { name })}
                        checked={isActive}
                        disabled={!isEditable || isPending}
                        onCheckedChange={(next) => void setActive(next)}
                    />
                )}
                {isEditable ? (
                    <ActionMenu
                        trigger={
                            <Button type='button' variant='ghost' size='icon-sm' aria-label={t('menu', { name })}>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={[
                            { key: 'edit', label: t('edit'), icon: <Pencil aria-hidden='true' />, onSelect: onEdit },
                            { key: 'remove', label: t('remove'), icon: <Trash2 aria-hidden='true' />, isDestructive: true, onSelect: onRemove },
                        ]}
                    />
                ) : null}
            </div>
            {isStopped(automation) ? (
                <div className='flex items-center gap-2 border-t border-border bg-muted/30 py-1.5 ps-4 pe-2'>
                    <p className='min-w-0 flex-1 text-2xs leading-4 text-destructive'>{writeFailure(automation)}</p>
                    {isEditable ? (
                        <Button type='button' variant='outline' size='xs' disabled={isPending} onClick={() => void setActive(true)}>
                            {t('restart')}
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </li>
    )
}

/** What happens by itself in a database, and its buttons. Those that have stopped come first. For a memo these are the buttons in its text. */
export const AutomationsDialog: FC<AutomationsDialogProps> = ({ page, onOpenChange, onDialogOpen }) => {
    const [removing, setRemoving] = useState<Automation | null>(null)

    const t = useTranslations('memo.automation')
    const tMemo = useTranslations('memo')
    const { sources } = useMemoState()
    const getSourceName = useSourceName()
    const { remove } = useAutomationCommands()
    const { data: automations, isPending, isError, refetch } = useQuery(automationsQueryOptions(page.id))

    const isOfDatabase = isDatabase(page)
    const isEditable = canEdit(page)
    const listed = (automations ?? []).toSorted((left, right) => Number(isStopped(right)) - Number(isStopped(left)))
    const choices = isOfDatabase ? listSources(sources, page.id) : []

    const edit = (automation: Automation | null, sourceId: string | null) =>
        onDialogOpen({ type: 'automation', page, automation, sourceId, isFromList: true })

    const renderList = () => {
        if (isPending) return <ListSkeleton label={t('title')} count={SKELETON_COUNT} />
        if (isError)
            return (
                <LoadError
                    title={t('loadFailed')}
                    description={t('needsConnection')}
                    retryLabel={tMemo('retry')}
                    onRetry={() => void refetch()}
                    className='p-4'
                />
            )
        return (
            <ScrollFrame>
                <ul aria-label={t('title')}>
                    {listed.map((automation) => (
                        <AutomationRow
                            key={automation.id}
                            automation={automation}
                            isEditable={isEditable}
                            onEdit={() => edit(automation, automation.sourceId)}
                            onRemove={() => setRemoving(automation)}
                        />
                    ))}
                    {listed.length === 0 ? (
                        <li className='border-b border-border px-4 py-3 text-xs leading-5 text-muted-foreground'>
                            {t(isOfDatabase ? 'empty' : 'emptyButtons')}
                        </li>
                    ) : null}
                </ul>
            </ScrollFrame>
        )
    }

    const addButton = (
        <Button
            type='button'
            variant='ghost'
            size='bar-sm'
            onClick={choices.length === 1 ? () => edit(null, choices[0]?.id ?? null) : undefined}
            className='h-10 shrink-0 justify-start px-4'>
            <Plus aria-hidden='true' />
            {t('automationNew')}
        </Button>
    )

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='automations-dialog'>
                <DialogHeader>
                    <DialogTitle>{t(isOfDatabase ? 'title' : 'buttons')}</DialogTitle>
                    <DialogDescription>{t(isOfDatabase ? 'description' : 'buttonsDescription')}</DialogDescription>
                </DialogHeader>
                {renderList()}
                {isOfDatabase && isEditable && choices.length === 1 ? addButton : null}
                {isOfDatabase && isEditable && choices.length > 1 ? (
                    <ActionMenu
                        align='start'
                        trigger={addButton}
                        items={choices.map((source) => ({ key: source.id, label: getSourceName(source), onSelect: () => edit(null, source.id) }))}
                    />
                ) : null}
                <ConfirmDialog
                    open={removing !== null}
                    title={t('removeTitle', { name: removing?.name ?? '' })}
                    description={t(removing?.trigger.type === 'button' ? 'removeButtonDescription' : 'removeDescription')}
                    cancelLabel={tMemo('cancel')}
                    confirmLabel={t('remove')}
                    isDestructive
                    onConfirm={async () => removing === null || (await remove(removing)) !== null}
                    onOpenChange={(isOpen) => !isOpen && setRemoving(null)}
                />
            </DialogContent>
        </Dialog>
    )
}
