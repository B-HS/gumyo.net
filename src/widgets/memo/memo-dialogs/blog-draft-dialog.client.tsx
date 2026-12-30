'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Label } from '@sharpening/core/components/label'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { connectionsQueryOptions } from '@entities/hub-memo/hub-memo.query'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useBlogCommand } from '@features/memo/connection/use-blog-command'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type BlogDraftDialogProps = { page: MemoPage; onOpenChange: (isOpen: boolean) => void }

const WAYS = ['again', 'new'] as const

/** Sends a memo to the blog as a draft, or once more to the post that it was sent to before. */
export const BlogDraftDialog: FC<BlogDraftDialogProps> = ({ page, onOpenChange }) => {
    const id = useId()
    const [way, setWay] = useState<(typeof WAYS)[number]>('again')
    const [isPending, setIsPending] = useState(false)
    const [hasConflict, setHasConflict] = useState(false)

    const t = useTranslations('memo')
    const { send } = useBlogCommand(page.id)
    const { data = [] } = useQuery(connectionsQueryOptions(page.id))
    const post = data.filter((connection) => connection.kind === 'post').findLast(({ detail }) => detail !== null)

    const isAgain = post !== undefined && way === 'again'
    const isScheduled = isAgain && post.detail?.status === 'scheduled'

    const submit = async () => {
        setIsPending(true)
        const result = await send({ isNew: !isAgain, overwrites: isAgain && hasConflict })
        setIsPending(false)
        if (result === 'done') onOpenChange(false)
        if (result === 'conflict') setHasConflict(true)
    }

    const handleWayChange = (next: string) => {
        const chosen = WAYS.find((other) => other === next)
        if (chosen === undefined) return
        setWay(chosen)
        setHasConflict(false)
    }

    const renderNotice = () => {
        if (isScheduled)
            return <ActionAlert variant='warning' title={t('connection.blogScheduledTitle')} description={t('connection.blogScheduled')} />
        if (hasConflict) return <ActionAlert variant='warning' title={t('connection.blogConflictTitle')} description={t('connection.blogConflict')} />
        return null
    }

    return (
        <Dialog open onOpenChange={(isOpen) => !isPending && onOpenChange(isOpen)}>
            <DialogContent data-slot='blog-draft-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('connection.blog')}</DialogTitle>
                    <DialogDescription>{t('connection.blogHint')}</DialogDescription>
                </DialogHeader>
                <DialogForm
                    submitLabel={t(isAgain && hasConflict ? 'connection.blogOverwrite' : 'connection.blogSend')}
                    cancelLabel={t('cancel')}
                    canSubmit={!isScheduled}
                    isPending={isPending}
                    onSubmit={() => void submit()}>
                    <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                        {post === undefined ? null : (
                            <div className='flex flex-col gap-2'>
                                <p id={`${id}-way`} className='text-xs leading-4 font-medium'>
                                    {t('connection.blogWay')}
                                </p>
                                <RadioGroup value={way} aria-labelledby={`${id}-way`} onValueChange={handleWayChange} className='flex flex-col gap-2'>
                                    {WAYS.map((value) => (
                                        <Label key={value} htmlFor={`${id}-${value}`} className='w-fit max-w-full gap-2 font-normal'>
                                            <RadioGroupItem id={`${id}-${value}`} value={value} />
                                            <span className='min-w-0 truncate leading-normal'>
                                                {t(value === 'again' ? 'connection.blogAgain' : 'connection.blogNew', { title: post.title })}
                                            </span>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                        )}
                        <p className='text-2xs leading-normal text-muted-foreground'>{t('connection.blogLeftOut')}</p>
                        {renderNotice()}
                    </ScrollFrame>
                </DialogForm>
            </DialogContent>
        </Dialog>
    )
}
