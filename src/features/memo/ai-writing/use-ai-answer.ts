'use client'

import { useEffect, useRef, useState } from 'react'
import { streamAiChat } from '@entities/ai/ai.api'
import type { AiChatMessage } from '@entities/ai/ai.type'
import { askLocalModel, LOCAL_MODEL_KEY, LOCAL_UNREACHABLE_CODE, readLocalModel } from '@entities/memo/ask/local-model'
import { type AiChoice, LOCAL_PROVIDER } from '@features/memo/ask/ai-choice'
import { ApiError } from '@shared/api/api-error'
import { readStoredValue } from '@shared/hooks/use-stored-value'

export type AiAnswer = { status: 'idle' | 'writing' | 'done' | 'failed'; text: string; error: unknown }

type AnswerOptions = { signal: AbortSignal; onDelta: (text: string) => void }

const IDLE: AiAnswer = { status: 'idle', text: '', error: null }

/** Asks a model once, through the hub with the key of the user or on this computer. */
export const askAi = async (choice: AiChoice, messages: AiChatMessage[], options: AnswerOptions) => {
    if (choice.provider !== LOCAL_PROVIDER) return streamAiChat({ ...choice, messages }, options)
    const model = readLocalModel(readStoredValue(LOCAL_MODEL_KEY))
    if (model === null) throw new ApiError(LOCAL_UNREACHABLE_CODE)
    await askLocalModel(model, messages, options)
}

/** An answer that comes piece by piece. A new question ends the one before, and so does closing. */
export const useAiAnswer = () => {
    const controllerRef = useRef<AbortController | null>(null)
    const [answer, setAnswer] = useState(IDLE)

    const stop = () => {
        controllerRef.current?.abort()
        setAnswer((current) => (current.status === 'writing' ? { ...current, status: current.text === '' ? 'idle' : 'done' } : current))
    }

    /** `onDone` gets the whole answer. */
    const ask = async (choice: AiChoice, messages: AiChatMessage[], onDone?: (text: string) => void) => {
        controllerRef.current?.abort()
        const controller = new AbortController()
        controllerRef.current = controller
        const { signal } = controller
        const change = (update: (current: AiAnswer) => AiAnswer) => {
            if (!signal.aborted) setAnswer(update)
        }
        const written = { text: '' }
        const handleDelta = (text: string) => {
            written.text += text
            change((current) => ({ ...current, text: written.text }))
        }
        setAnswer({ status: 'writing', text: '', error: null })
        try {
            await askAi(choice, messages, { signal, onDelta: handleDelta })
            if (signal.aborted) return
            if (written.text.trim() === '') throw new ApiError('INVALID_RESPONSE')
            setAnswer({ status: 'done', text: written.text, error: null })
            onDone?.(written.text)
        } catch (error) {
            change((current) => ({ ...current, status: 'failed', error }))
        }
    }

    useEffect(() => () => controllerRef.current?.abort(), [])

    return { answer, ask, stop }
}
