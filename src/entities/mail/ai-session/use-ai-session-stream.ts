'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { streamAiSessionAnswer } from '@entities/mail/ai-session/ai-session.api'
import { AI_CHAT_ERROR_CODE, type AiChatError, type AiChatStreamStatus, type AiChatTurn } from '@entities/mail/ai-session/ai-session.schema'
import { getServerMessage, isApiError } from '@shared/api/api-error'
import { MAIL_QUERY_KEY } from '@shared/mail/query/query-key'

type SendParams = {
    sessionId: string
    modelId: string
    content: string
    featureKey: string
    buildContext?: (signal: AbortSignal) => Promise<string>
}

const toChatError = (error: unknown): AiChatError =>
    isApiError(error)
        ? { code: error.code, message: getServerMessage(error), details: error.details }
        : { code: AI_CHAT_ERROR_CODE.FAILED, message: null }

const withAnswer = (turns: AiChatTurn[], content: string) =>
    turns.at(-1)?.role === 'assistant' ? [...turns.slice(0, -1), { role: 'assistant' as const, content }] : turns

const withoutEmptyAnswer = (turns: AiChatTurn[]) => {
    const lastTurn = turns.at(-1)
    return lastTurn?.role === 'assistant' && lastTurn.content === '' ? turns.slice(0, -1) : turns
}

const withoutLastPair = (turns: AiChatTurn[]) => {
    const questions = turns.at(-1)?.role === 'assistant' ? turns.slice(0, -1) : turns
    return questions.at(-1)?.role === 'user' ? questions.slice(0, -1) : questions
}

/**
 * Keeps the turns of one stored conversation and its running answer. While an answer is running, `send` and `retry` do nothing.
 * `stop` removes the last question together with its answer, because the hub does not store an unfinished answer.
 * `send` and `retry` resolve to whether the whole answer arrived.
 */
export const useAiSessionStream = () => {
    const controllerRef = useRef<AbortController | null>(null)
    const lastSendRef = useRef<SendParams | null>(null)

    const [turns, setTurns] = useState<AiChatTurn[]>([])
    const [status, setStatus] = useState<AiChatStreamStatus>('idle')
    const [error, setError] = useState<AiChatError | null>(null)

    const queryClient = useQueryClient()

    const stop = () => controllerRef.current?.abort()

    const hydrate = (messages: readonly AiChatTurn[]) => {
        stop()
        controllerRef.current = null
        lastSendRef.current = null
        setTurns(messages.map(({ role, content }) => ({ role, content })))
        setStatus('idle')
        setError(null)
    }

    const reset = () => hydrate([])

    const send = async (params: SendParams) => {
        if (controllerRef.current) return false

        const { buildContext, featureKey, ...question } = params
        const controller = new AbortController()
        const { signal } = controller
        controllerRef.current = controller
        lastSendRef.current = params
        setStatus('streaming')
        setError(null)
        setTurns((current) => [...current, { role: 'user', content: question.content }, { role: 'assistant', content: '' }])

        try {
            const context = await buildContext?.(signal)
            signal.throwIfAborted()
            await streamAiSessionAnswer(
                { ...question, context },
                { signal, onAnswer: (answer) => setTurns((current) => withAnswer(current, answer)) },
            )
            if (controllerRef.current === controller) setStatus('idle')
            queryClient.invalidateQueries({ queryKey: MAIL_QUERY_KEY.AI_SESSION.LIST(featureKey) })
            queryClient.invalidateQueries({ queryKey: MAIL_QUERY_KEY.AI_SESSION.MESSAGES(question.sessionId) })
            return true
        } catch (failure) {
            if (controllerRef.current !== controller) return false
            if (signal.aborted) {
                setTurns(withoutLastPair)
                setStatus('idle')
                return false
            }
            setTurns(withoutEmptyAnswer)
            setError(toChatError(failure))
            setStatus('error')
            return false
        } finally {
            if (controllerRef.current === controller) controllerRef.current = null
        }
    }

    const retry = async (params: SendParams | null = lastSendRef.current) => {
        if (!params || controllerRef.current) return false
        setTurns(withoutLastPair)
        return send(params)
    }

    useEffect(() => () => controllerRef.current?.abort(), [])

    return { turns, status, error, send, stop, reset, hydrate, retry }
}
