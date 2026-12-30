'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { createContext, type FC, type PropsWithChildren, use, useEffect, useEffectEvent, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { createRecorder, type Recorder, type RecorderNews } from '@features/memo/audio/recorder'
import { RecordingPanel } from '@features/memo/audio/recording-panel'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const RecorderContext = createContext<Recorder | null>(null)

const NEWS_KEYS = { saved: 'recordSaved', apart: 'recordApart', downloaded: 'recordDownloaded', deaf: 'recordDeaf' } as const satisfies Record<
    RecorderNews,
    string
>

const getServerRecording = () => null

/** Passes news on to whoever shows them now. */
const createNews = () => {
    const listeners = new Set<(news: RecorderNews) => void>()
    return {
        tell: (news: RecorderNews) => listeners.forEach((listener) => listener(news)),
        subscribe: (listener: (news: RecorderNews) => void) => {
            listeners.add(listener)
            return () => void listeners.delete(listener)
        },
    }
}

/** Holds the one recording of this page and shows it above every screen. */
export const RecorderProvider: FC<PropsWithChildren> = ({ children }) => {
    const store = useMemoStore()
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const [news] = useState(createNews)
    const [recorder] = useState(() =>
        createRecorder({
            store,
            onNews: news.tell,
            onTranscript: (fileId) => void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.TRANSCRIPT(fileId) }),
        }),
    )
    const recording = useSyncExternalStore(recorder.subscribe, recorder.getRecording, getServerRecording)

    const handleNews = useEffectEvent((kind: RecorderNews) => {
        toast[kind === 'saved' ? 'success' : 'error'](t(NEWS_KEYS[kind]))
    })

    const isRecording = recording !== null

    useEffect(() => {
        void recorder.sendTranscripts()
        return news.subscribe((kind) => handleNews(kind))
    }, [news, recorder])

    /** The browser asks before it closes a page that still records. */
    useEffect(() => {
        if (!isRecording) return
        const keepOpen = (event: BeforeUnloadEvent) => event.preventDefault()
        window.addEventListener('beforeunload', keepOpen)
        return () => window.removeEventListener('beforeunload', keepOpen)
    }, [isRecording])

    return (
        <RecorderContext value={recorder}>
            {children}
            {recording === null ? null : <RecordingPanel recorder={recorder} recording={recording} />}
        </RecorderContext>
    )
}

export const useRecorder = () => {
    const recorder = use(RecorderContext)
    if (recorder === null) throw new Error('RecorderProvider is missing')
    return recorder
}

/** The running recording, or `null`. */
export const useRecording = () => {
    const recorder = useRecorder()
    return useSyncExternalStore(recorder.subscribe, recorder.getRecording, getServerRecording)
}
