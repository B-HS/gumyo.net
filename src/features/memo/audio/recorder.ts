import { BODY_FIELD } from '@entities/memo/body/body-document'
import { fileApi } from '@entities/memo/file/file.api'
import type { Transcript } from '@entities/memo/file/file.schema'
import { forgetPendingTranscript, keepPendingTranscript, readPendingTranscripts } from '@entities/memo/file/pending-transcripts'
import type { MemoStore } from '@entities/memo/sync/memo-store'
import { addSound, changeSoundFile, removeSound } from '@features/memo/audio/sound-blocks'
import { listenToSpeech } from '@features/memo/audio/speech-listener'
import { downloadBlob } from '@shared/lib/download-blob'

/** Where a recording goes. */
export type RecordingPlace = {
    pageId: string
    /** What stands in the text until the recording has a file. It is the sound itself when that goes on. */
    blockFileId: string
    name: string
    /** The sound that goes on. */
    earlier: { fileId: string; durationMs: number } | null
    /** What is said becomes the minutes of a meeting. */
    isMeeting?: boolean
}

export type Recording = RecordingPlace & {
    status: 'recording' | 'paused' | 'saving'
    /** What was recorded before the last pause. */
    keptMs: number
    startedAt: number
    isListening: boolean
    /** What is being said now. */
    hearing: string
    heard: Transcript
}

/** `apart` means that a sound could not go on, so that the new part stands on its own. */
export type RecorderNews = 'saved' | 'apart' | 'downloaded' | 'deaf'

type RecorderOptions = { store: MemoStore; onNews: (news: RecorderNews) => void; onTranscript: (fileId: string) => void }

type Listening = { language: string; isLocal: boolean }

type Work = {
    stream: MediaStream
    recorder: MediaRecorder
    chunks: Blob[]
    /** How it is written down, also while the recording is paused. */
    listening: Listening | null
    stopListening: (() => void) | null
    release: () => void
}

/** The first one plays everywhere. Not every browser can record it. */
const RECORDED_TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']
const BITRATE = 96_000
const CHUNK_MS = 1000
const MIN_BYTES = 1
const AUDIO = 'audio'
const MP4_TYPE = 'audio/mp4'

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop())

/** How long a recording is by now. */
export const getRecordedMs = ({ status, keptMs, startedAt }: Recording) => keptMs + (status === 'recording' ? Date.now() - startedAt : 0)

/** Records apart from the screens, so that the user can go on writing, also in another memo. */
export const createRecorder = ({ store, onNews, onTranscript }: RecorderOptions) => {
    const listeners = new Set<() => void>()
    const state: { recording: Recording | null; work: Work | null; isStarting: boolean; finishedMeetingId: string | null } = {
        recording: null,
        work: null,
        isStarting: false,
        finishedMeetingId: null,
    }

    const show = (recording: Recording | null) => {
        state.recording = recording
        listeners.forEach((listener) => listener())
    }

    const change = (changes: Partial<Recording>) => {
        if (state.recording !== null) show({ ...state.recording, ...changes })
    }

    const getBody = (pageId: string) => store.bodies.getBody(pageId).document?.getXmlFragment(BODY_FIELD) ?? null

    const stopListening = () => {
        state.work?.stopListening?.()
        if (state.work !== null) state.work.stopListening = null
    }

    const forgetListening = () => {
        stopListening()
        if (state.work !== null) state.work.listening = null
        change({ isListening: false })
    }

    const hearOn = () => {
        if (state.work?.listening == null) return
        state.work.stopListening = listenToSpeech({
            ...state.work.listening,
            getMs: () => (state.recording === null ? 0 : Math.round(getRecordedMs(state.recording))),
            onSegment: (segment) => change({ heard: [...(state.recording?.heard ?? []), segment] }),
            onHearing: (hearing) => change({ hearing }),
            onFailure: () => {
                forgetListening()
                onNews('deaf')
            },
        })
    }

    /** Ends the recording and returns what it holds. */
    const stopRecorder = ({ recorder, chunks }: Work) =>
        new Promise<Blob>((resolve) => {
            const finish = () => resolve(new Blob(chunks, { type: recorder.mimeType.split(';')[0] }))
            if (recorder.state === 'inactive') {
                finish()
                return
            }
            recorder.addEventListener('stop', finish, { once: true })
            recorder.stop()
        })

    const sendTranscripts = async () => {
        for (const [fileId, transcript] of Object.entries(readPendingTranscripts())) {
            if (!(await store.files.waitForArrival(fileId))) continue
            try {
                await fileApi.writeTranscript(fileId, transcript)
                forgetPendingTranscript(fileId)
                onTranscript(fileId)
            } catch (error) {
                console.warn('[memo] 받아쓴 글을 보내지 못했다', error)
            }
        }
    }

    const saveSound = async (place: RecordingPlace, content: Blob, extension: string) => {
        const file = new File([content], `${place.name}${extension}`, { type: content.type })
        const [added] = await store.addFiles(place.pageId, [file], AUDIO)
        if (added === undefined) throw new Error('the sound was not taken')
        return added.id
    }

    const readEarlierTranscript = (fileId: string) => fileApi.readTranscript(fileId).catch(() => [])

    const save = async (recording: Recording, content: Blob) => {
        const { pageId, blockFileId, name, earlier, heard } = recording
        const join = async (contents: readonly Blob[]) => (await import('@features/memo/audio/join-sounds')).joinSounds(contents)
        /** What the browser made plays as well, but does not say how long it is. */
        const own = async () => {
            const raw = { content, extension: content.type === MP4_TYPE ? '.m4a' : '.webm', lastStartMs: 0 }
            return { ...(await join([content]).catch(() => raw)), isJoined: false }
        }
        const joined =
            earlier === null
                ? await own()
                : await store.files
                      .readContent(earlier.fileId)
                      .then(async (former) => ({ ...(await join([former, content])), isJoined: true }))
                      .catch(own)
        const fileId = await saveSound(recording, joined.content, joined.extension)
        if (recording.isMeeting === true && heard.length > 0) state.finishedMeetingId = fileId
        const body = getBody(pageId)
        const isApart = earlier !== null && !joined.isJoined
        if (body === null) throw new Error('the text of the recording is closed')
        if (isApart || !changeSoundFile(body, blockFileId, fileId)) addSound(body, fileId, name)

        const shiftMs = joined.isJoined ? joined.lastStartMs : 0
        const former = joined.isJoined && earlier !== null ? await readEarlierTranscript(earlier.fileId) : []
        const transcript = [...former, ...heard.map(({ startMs, endMs, text }) => ({ startMs: startMs + shiftMs, endMs: endMs + shiftMs, text }))]
        if (transcript.length > 0) {
            keepPendingTranscript(fileId, transcript)
            onTranscript(fileId)
            void sendTranscripts()
        }
        onNews(isApart ? 'apart' : 'saved')
    }

    const end = () => {
        state.work?.release()
        state.work = null
        show(null)
    }

    const finish = async () => {
        const { work } = state
        if (work === null || state.recording === null || state.recording.status === 'saving') return
        stopListening()
        change({ keptMs: getRecordedMs(state.recording), status: 'saving' })
        const content = await stopRecorder(work)
        stopTracks(work.stream)
        const recording = state.recording
        try {
            await save(recording, content)
        } catch (error) {
            console.error('[memo] 녹음을 메모에 넣지 못했다', error)
            if (content.size >= MIN_BYTES) downloadBlob(content, recording.name)
            onNews('downloaded')
        } finally {
            end()
        }
    }

    return {
        subscribe: (listener: () => void) => {
            listeners.add(listener)
            return () => void listeners.delete(listener)
        },
        getRecording: () => state.recording,
        /** Asks for the microphone and begins. Rejects when there is none or the user does not allow it. Resolves to `false` while it already records. */
        start: async (place: RecordingPlace) => {
            if (state.recording !== null || state.isStarting) return false
            state.isStarting = true
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
                const mimeType = RECORDED_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
                const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: BITRATE })
                const work: Work = {
                    stream,
                    recorder,
                    chunks: [],
                    listening: null,
                    stopListening: null,
                    /** Keeps the text open, so that the sound finds its place although the user looks at something else. */
                    release: store.bodies.subscribe(place.pageId, () => undefined),
                }
                recorder.addEventListener('dataavailable', ({ data }) => {
                    if (data.size > 0) work.chunks.push(data)
                })
                stream.getAudioTracks()[0]?.addEventListener('ended', () => void finish())
                recorder.start(CHUNK_MS)
                state.work = work
                show({ ...place, status: 'recording', keptMs: 0, startedAt: Date.now(), isListening: false, hearing: '', heard: [] })
                return true
            } finally {
                state.isStarting = false
            }
        },
        pause: () => {
            if (state.work === null || state.recording?.status !== 'recording') return
            stopListening()
            state.work.recorder.pause()
            change({ keptMs: getRecordedMs(state.recording), status: 'paused' })
        },
        resume: () => {
            if (state.work === null || state.recording?.status !== 'paused') return
            state.work.recorder.resume()
            change({ startedAt: Date.now(), status: 'recording' })
            hearOn()
        },
        /** Writes down what is said from now on. */
        listen: (listening: Listening) => {
            if (state.work === null) return
            state.work.listening = listening
            change({ isListening: true })
            if (state.recording?.status === 'recording') hearOn()
        },
        stopListening: forgetListening,
        finish,
        /** The sound of a meeting that is over and has no minutes yet. */
        getFinishedMeeting: () => state.finishedMeetingId,
        forgetFinishedMeeting: () => {
            state.finishedMeetingId = null
        },
        /** Throws the recording away. A sound that went on stays as it was. */
        discard: async () => {
            const { work, recording } = state
            if (work === null || recording === null || recording.status === 'saving') return
            stopListening()
            await stopRecorder(work)
            stopTracks(work.stream)
            const body = getBody(recording.pageId)
            if (recording.earlier === null && body !== null) removeSound(body, recording.blockFileId)
            end()
        },
        sendTranscripts,
    }
}

export type Recorder = ReturnType<typeof createRecorder>
