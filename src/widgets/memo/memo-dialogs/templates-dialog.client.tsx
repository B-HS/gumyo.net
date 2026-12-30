'use client'

import { Plus, Repeat, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { listTemplates } from '@entities/memo/database/database-parts'
import { useTemplateCommands } from '@features/memo/database/use-template-commands'
import { useTemplateName } from '@features/memo/database/use-template-name'
import { useTemplateRules } from '@features/memo/reminder/use-template-rules'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type TemplatesDialogProps = {
    source: MemoSource
    viewId: string
    onOpenChange: (isOpen: boolean) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** What new rows can begin with. A press opens one beside the database to change it. */
export const TemplatesDialog: FC<TemplatesDialogProps> = ({ source, viewId, onOpenChange, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { remove } = useMemoCommands()
    const { createTemplate, setDefaultTemplate } = useTemplateCommands()
    const getTemplateName = useTemplateName()
    const { writeRule } = useTemplateRules()

    const templates = listTemplates(pages, source.id)
    const { defaultTemplateId } = source.settings

    const open = (id: string) => {
        openHref(createDatabaseHref(source.databaseId, viewId, id))
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='templates-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('database.templates')}</DialogTitle>
                    <DialogDescription>{t('database.templatesDescription')}</DialogDescription>
                </DialogHeader>
                <ScrollFrame>
                    <ul aria-label={t('database.templates')}>
                        {templates.map((template) => {
                            const name = getTemplateName(template)
                            const isDefault = template.id === defaultTemplateId
                            const rule = writeRule(template.id)
                            const notes = [isDefault ? t('database.templateIsDefault') : null, rule].filter((note) => note !== null)
                            return (
                                <li key={template.id} className='flex h-11 items-stretch gap-1 border-b border-border pe-2'>
                                    <button
                                        type='button'
                                        onClick={() => open(template.id)}
                                        className='flex min-w-0 flex-1 items-center gap-2 ps-4 text-start text-xs outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                                        <span className='min-w-0 truncate leading-normal'>{name}</span>
                                        {notes.length === 0 ? null : (
                                            <span className='shrink-0 text-2xs text-muted-foreground'>{notes.join(', ')}</span>
                                        )}
                                    </button>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-sm'
                                        aria-pressed={rule !== null}
                                        aria-label={t('database.templateRepeat', { name })}
                                        className={cn('self-center', rule === null && 'text-muted-foreground')}
                                        onClick={() => onDialogOpen({ type: 'template-repeat', source, viewId, template })}>
                                        <Repeat aria-hidden='true' />
                                    </Button>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-sm'
                                        aria-pressed={isDefault}
                                        aria-label={t('database.templateDefault', { name })}
                                        className='self-center'
                                        onClick={() => void setDefaultTemplate(source, isDefault ? undefined : template.id)}>
                                        <Star aria-hidden='true' className={cn(isDefault && 'fill-current')} />
                                    </Button>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-sm'
                                        aria-label={t('database.templateRemove', { name })}
                                        className='self-center'
                                        onClick={() => remove(template)}>
                                        <Trash2 aria-hidden='true' />
                                    </Button>
                                </li>
                            )
                        })}
                        {templates.length === 0 ? <li className='px-4 py-3 text-xs text-muted-foreground'>{t('database.templatesEmpty')}</li> : null}
                    </ul>
                </ScrollFrame>
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    onClick={() => open(createTemplate(source))}
                    className='h-10 shrink-0 justify-start px-4'>
                    <Plus aria-hidden='true' />
                    {t('database.templateAdd')}
                </Button>
            </DialogContent>
        </Dialog>
    )
}
