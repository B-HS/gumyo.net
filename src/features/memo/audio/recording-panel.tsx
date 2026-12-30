'use client'

import { Captions, Check, Pause, Play, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useState } from 'react'
import { RecordedTime } from '@features/memo/audio/recorded-time'
import type { Recorder, Recording } from '@features/memo/audio/recorder'
import { canListen, canListenLocally } from '@features/memo/audio/speech-listener'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import type { Locale } from '@shared/i18n/locale'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type RecordingPanelProps = { recorder: Recorder; recording: Recording }

const LISTENING_KEY = 'memo-listening'
const AGREED = 'agreed'
const SPEECH_LANGUAGES = { ko: 'ko-KR', ja: 'ja-JP', en: 'en-US' } as const satisfies Record<Locale, string>

/** Shows the running recording above every screen, so that it can be ended from anywhere. */
export const RecordingPanel: FC<RecordingPanelProps> = ({ recorder, recording }) => {
    const [asking, setAsking] = useState<'listen' | 'discard' | null>(null)

    const t = useTranslations('memo')
    const language = SPEECH_LANGUAGES[useLocale() as Locale]
    const { pages } = useMemoState()
    const getName = usePageName()

    const { pageId, status, isListening, hearing, heard } = recording
    const page = pages.get(pageId)
    const isSaving = status === 'saving'
    /** The hub would get what was heard in a locked memo as plain text. */
    const canWriteDown = canListen() && page?.encryption === null
    const lastWords = hearing === '' ? heard.at(-1)?.text : hearing

    const handleListen = async () => {
        if (isListening) {
            recorder.stopListening()
            return
        }
        const isLocal = await canListenLocally(language)
        if (isLocal || readStoredValue(LISTENING_KEY) === AGREED) recorder.listen({ language, isLocal })
        else setAsking('listen')
    }

    const listenAtOnce = useEffectEvent(() => {
        if (recording.isMeeting === true && canWriteDown && !isListening) void handleListen()
    })

    useEffect(() => {
        const timer = setTimeout(listenAtOnce)
        return () => clearTimeout(timer)
    }, [])

    return (
        <section
            aria-label={t('recording')}
            data-slot='recording-panel'
            className='fixed inset-x-3 bottom-16 z-40 flex flex-col border border-border bg-card text-card-foreground shadow-lg sm:left-auto sm:w-96 print:hidden'>
            <div className='flex h-10 min-w-0 items-stretch'>
                <div className='flex min-w-0 flex-1 items-center gap-3 ps-3 pe-2'>
                    <RecordedTime recording={recording} />
                    {page === undefined ? null : (
                        <MemoLink
                            href={createPageHref(page.id, { type: 'all' })}
                            className='min-w-0 truncate text-2xs text-muted-foreground hover:text-foreground'>
                            {getName(page)}
                        </MemoLink>
                    )}
                </div>
                {canWriteDown ? (
                    <BarIconButton
                        label={t(isListening ? 'recordListenStop' : 'recordListen')}
                        isActive={isListening}
                        line='start'
                        disabled={isSaving}
                        tooltipSide='top'
                        onClick={() => void handleListen()}>
                        <Captions aria-hidden='true' />
                    </BarIconButton>
                ) : null}
                <BarIconButton
                    label={t(status === 'paused' ? 'recordResume' : 'recordPause')}
                    line='start'
                    disabled={isSaving}
                    tooltipSide='top'
                    onClick={status === 'paused' ? recorder.resume : recorder.pause}>
                    {status === 'paused' ? <Play aria-hidden='true' /> : <Pause aria-hidden='true' />}
                </BarIconButton>
                <BarIconButton label={t('recordDiscard')} line='start' disabled={isSaving} tooltipSide='top' onClick={() => setAsking('discard')}>
                    <Trash2 aria-hidden='true' />
                </BarIconButton>
                <BarButton
                    tone='primary'
                    line='none'
                    label={t('recordFinish')}
                    icon={<Check />}
                    isBusy={isSaving}
                    onClick={() => void recorder.finish()}
                />
            </div>
            {isListening ? (
                <p aria-live='polite' className='line-clamp-2 border-t border-border px-3 py-2 text-xs leading-5 text-muted-foreground'>
                    {lastWords ?? t('recordHearing')}
                </p>
            ) : null}
            {asking === 'listen' ? (
                <ConfirmDialog
                    open
                    title={t('recordListenTitle')}
                    description={t(recording.isMeeting === true ? 'meetingListenDescription' : 'recordListenDescription')}
                    cancelLabel={t('cancel')}
                    confirmLabel={t('recordListen')}
                    onConfirm={() => {
                        writeStoredValue(LISTENING_KEY, AGREED)
                        recorder.listen({ language, isLocal: false })
                    }}
                    onOpenChange={() => setAsking(null)}
                />
            ) : null}
            {asking === 'discard' ? (
                <ConfirmDialog
                    open
                    isDestructive
                    title={t('recordDiscardTitle')}
                    description={t(recording.earlier === null ? 'recordDiscardDescription' : 'recordDiscardAdded')}
                    cancelLabel={t('cancel')}
                    confirmLabel={t('recordDiscard')}
                    onConfirm={recorder.discard}
                    onOpenChange={() => setAsking(null)}
                />
            ) : null}
        </section>
    )
}
