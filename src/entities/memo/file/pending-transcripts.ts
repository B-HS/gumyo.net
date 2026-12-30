import { z } from 'zod'
import { type Transcript, transcriptSchema } from '@entities/memo/file/file.schema'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const PENDING_KEY = 'memo-transcripts'

const pendingSchema = z.record(z.string(), transcriptSchema)

/** What was heard in sounds that the hub does not have yet, by the id of the file. */
export const readPendingTranscripts = () => parseStoredJson(readStoredValue(PENDING_KEY), pendingSchema) ?? {}

export const keepPendingTranscript = (fileId: string, transcript: Transcript) =>
    writeStoredValue(PENDING_KEY, JSON.stringify({ ...readPendingTranscripts(), [fileId]: transcript }))

export const forgetPendingTranscript = (fileId: string) => {
    const others = Object.entries(readPendingTranscripts()).filter(([id]) => id !== fileId)
    writeStoredValue(PENDING_KEY, JSON.stringify(Object.fromEntries(others)))
}
