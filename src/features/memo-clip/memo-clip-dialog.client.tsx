'use client'

import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { NextIntlClientProvider, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { createMemoPageUrl } from '@entities/hub-memo/hub-memo-page-url'
import { connectedPagesQueryOptions } from '@entities/hub-memo/hub-memo.query'
import { type ConnectionTarget, getTargetId } from '@entities/hub-memo/hub-memo.schema'
import { MemoChoice } from '@features/memo-clip/memo-choice'
import { MemoClipForm } from '@features/memo-clip/memo-clip-form'
import { useClipCommands } from '@features/memo-clip/use-clip-commands'
import type { Locale } from '@shared/i18n/locale'
import en from '@shared/messages/memo-clip/en.json'
import ja from '@shared/messages/memo-clip/ja.json'
import ko from '@shared/messages/memo-clip/ko.json'
import { ListRow } from '@shared/ui/list-row'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type ClipSource = { target: ConnectionTarget; title: string }

type MemoClipDialogProps = {
    source: ClipSource
    /** The sites do not have its sentences, since most of their visitors never open it. */
    locale: Locale
    onClose: () => void
    onCloseAutoFocus?: (event: Event) => void
}

const CATALOGS = { ko, en, ja }
const TIME_ZONE = 'Asia/Seoul'

const MemoClipContent: FC<Omit<MemoClipDialogProps, 'locale'>> = ({ source: { target, title }, onClose, onCloseAutoFocus }) => {
    const [mode, setMode] = useState<'new' | 'existing'>('new')

    const t = useTranslations('memoClip')
    const { clip, connect } = useClipCommands(target)
    const { data: connected = [] } = useQuery(connectedPagesQueryOptions(target.kind, [getTargetId(target)]))

    return (
        <Dialog open onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent data-slot='memo-clip-dialog' onCloseAutoFocus={onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{t('title')}</DialogTitle>
                    <DialogDescription className='truncate'>{title}</DialogDescription>
                </DialogHeader>
                {connected.length > 0 ? (
                    <section aria-label={t('connected')}>
                        <SectionBar title={t('connected')} count={connected.length} headingTag='h3' />
                        <ScrollFrame className='max-h-36'>
                            <ul>
                                {connected.map(({ id, page }) => (
                                    <ListRow
                                        key={id}
                                        title={page.title === '' ? t('untitled') : page.title}
                                        leading={<FileText aria-hidden='true' className='size-3.5 text-muted-foreground' />}
                                        href={createMemoPageUrl(page.id)}
                                        isExternal
                                        linkTitle={t('openInNewTab')}
                                    />
                                ))}
                            </ul>
                        </ScrollFrame>
                    </section>
                ) : null}
                <SegmentedControl
                    variant='flush'
                    isFullWidth
                    aria-label={t('mode')}
                    value={mode}
                    onChange={setMode}
                    options={[
                        { value: 'new', label: t('new') },
                        { value: 'existing', label: t('existing') },
                    ]}
                    className='h-9 shrink-0 border-s-0 border-b border-border'
                />
                {mode === 'new' ? (
                    <MemoClipForm kind={target.kind} sourceTitle={title} onClip={clip} onDone={onClose} />
                ) : (
                    <MemoChoice onChoose={connect} onDone={onClose} />
                )}
            </DialogContent>
        </Dialog>
    )
}

/** Sends a mail, an article or a file of a site to a memo, and shows the memos that are connected to it. */
export const MemoClipDialog: FC<MemoClipDialogProps> = ({ locale, ...props }) => (
    <NextIntlClientProvider locale={locale} messages={CATALOGS[locale]} timeZone={TIME_ZONE}>
        <MemoClipContent {...props} />
    </NextIntlClientProvider>
)
