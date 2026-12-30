import type { Transcript } from '@entities/memo/file/file.schema'

type Recognition = EventTarget & {
    lang: string
    continuous: boolean
    interimResults: boolean
    processLocally?: boolean
    start: () => void
    stop: () => void
    abort: () => void
}

type RecognitionOptions = { langs: readonly string[]; processLocally: boolean }

type RecognitionClass = { new (): Recognition; available?: (options: RecognitionOptions) => Promise<string> }

type ResultEvent = Event & { resultIndex: number; results: SpeechRecognitionResultList }

type ListenerOptions = {
    language: string
    isLocal: boolean
    /** Where the recording is now. */
    getMs: () => number
    onSegment: (segment: Transcript[number]) => void
    /** What is being said, which may still change. */
    onHearing: (text: string) => void
    onFailure: () => void
}

declare global {
    interface Window {
        SpeechRecognition?: RecognitionClass
        webkitSpeechRecognition?: RecognitionClass
    }
}

/** The browser goes on by itself after these. */
const HARMLESS_ERRORS: readonly string[] = ['no-speech', 'aborted']
const AVAILABLE = 'available'

const getRecognition = () => (typeof window === 'undefined' ? undefined : (window.SpeechRecognition ?? window.webkitSpeechRecognition))

export const canListen = () => getRecognition() !== undefined

/** Whether this browser understands speech without sending it to its maker. */
export const canListenLocally = async (language: string) => {
    try {
        return (await getRecognition()?.available?.({ langs: [language], processLocally: true })) === AVAILABLE
    } catch {
        return false
    }
}

const toText = (results: readonly SpeechRecognitionResult[]) =>
    results
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim()

/** Writes down what is said until it is stopped. Browsers end it after a silence, so it is started again. */
export const listenToSpeech = ({ language, isLocal, getMs, onSegment, onHearing, onFailure }: ListenerOptions) => {
    const Recognition = getRecognition()
    if (Recognition === undefined) return null
    const recognition = new Recognition()
    const work: { isStopped: boolean; startMs: number | null; hearing: string } = { isStopped: false, startMs: null, hearing: '' }

    const write = (text: string) => {
        const endMs = getMs()
        if (text !== '') onSegment({ startMs: Math.min(work.startMs ?? endMs, endMs), endMs, text })
        work.startMs = null
    }

    const hear = (text: string) => {
        work.hearing = text
        onHearing(text)
    }

    /** What is being said counts as said. */
    const stop = () => {
        if (work.isStopped) return
        work.isStopped = true
        write(work.hearing)
        hear('')
        recognition.abort()
    }

    const start = () => {
        try {
            recognition.start()
        } catch {
            stop()
            onFailure()
        }
    }

    recognition.lang = language
    recognition.continuous = true
    recognition.interimResults = true
    if (isLocal) recognition.processLocally = true
    recognition.addEventListener('result', (event) => {
        if (work.isStopped) return
        const { resultIndex, results } = event as ResultEvent
        work.startMs ??= getMs()
        const changed = Array.from(results).slice(resultIndex)
        const finished = changed.filter(({ isFinal }) => isFinal)
        if (finished.length > 0) write(toText(finished))
        hear(toText(changed.filter(({ isFinal }) => !isFinal)))
    })
    recognition.addEventListener('error', (event) => {
        if (work.isStopped || HARMLESS_ERRORS.includes('error' in event ? String(event.error) : '')) return
        stop()
        onFailure()
    })
    recognition.addEventListener('end', () => {
        if (!work.isStopped) start()
    })
    start()
    return stop
}
