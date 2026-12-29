import type { QueryClient } from '@tanstack/react-query'
import { askApi } from '@entities/memo/ask/ask.api'
import type { AskFound, AskMessage, AskScope } from '@entities/memo/ask/ask.schema'
import { askLocalModel, LOCAL_MODEL_KEY, LOCAL_UNREACHABLE_CODE, readLocalModel } from '@entities/memo/ask/local-model'
import { type AiChoice, LOCAL_PROVIDER } from '@features/memo/ask/ai-choice'
import { ApiError } from '@shared/api/api-error'
import { readStoredValue } from '@shared/hooks/use-stored-value'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export type AskRequest = {
    askId: string
    question: string
    choice: AiChoice
    /** Makes the conversation first when the hub does not have it. */
    scope: AskScope | null
    isNew: boolean
}

/** A question whose answer is on its way, or did not come. */
export type AskRun = { request: AskRequest; found: AskFound | null; text: string; error: unknown }

/** What the hub answers without asking a model. It is the same sentence in every language. */
const NOTHING_FOUND = '메모에서 찾지 못했습니다.'

/** Keeps the running answers apart from the screens, so that an answer goes on while the user looks at something else. */
export const createAskRuns = (queryClient: QueryClient) => {
    const runs = new Map<string, AskRun>()
    const controllers = new Map<string, AbortController>()
    /** Answers that were found by their words alone. The hub does not keep it. */
    const plainAnswers = new Set<string>()
    const listeners = new Set<() => void>()

    const setRun = (askId: string, run: AskRun | null) => {
        if (run === null) runs.delete(askId)
        else runs.set(askId, run)
        listeners.forEach((listener) => listener())
    }

    const askLocal = async (
        { askId, question }: AskRequest,
        signal: AbortSignal,
        onFound: (found: AskFound) => void,
        onDelta: (text: string) => void,
    ) => {
        const model = readLocalModel(readStoredValue(LOCAL_MODEL_KEY))
        if (model === null) throw new ApiError(LOCAL_UNREACHABLE_CODE)

        const { system, messages, usedVectors, sources } = await askApi.createPrompt(askId, question, signal)
        onFound({ usedVectors, sources })
        const content =
            messages.length === 0
                ? NOTHING_FOUND
                : await askLocalModel(model, [{ role: 'system', content: system }, ...messages], { signal, onDelta })
        if (content.trim() === '') throw new ApiError('INVALID_RESPONSE')
        return askApi.addAnswer(askId, { question, content, modelId: model.modelId, sources })
    }

    const keep = async (askId: string, question: string, answer: AskMessage) => {
        const queryKey = MEMO_QUERY_KEY.ASK_MESSAGES(askId)
        const asked: AskMessage = {
            ...answer,
            id: `question-${answer.id}`,
            role: 'user',
            content: question,
            sources: [],
            provider: null,
            modelId: null,
        }
        await queryClient.cancelQueries({ queryKey })
        queryClient.setQueryData<readonly AskMessage[]>(queryKey, (former = []) =>
            former.some(({ id }) => id === answer.id) ? former : [...former, asked, answer],
        )
        void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.ASKS })
    }

    /** Asks and keeps the answer. A failure stays with the question until it is asked again or put away. */
    const ask = async (request: AskRequest) => {
        const { askId, question, choice, scope, isNew } = request
        controllers.get(askId)?.abort()
        const controller = new AbortController()
        const { signal } = controller
        controllers.set(askId, controller)

        let run: AskRun = { request, found: null, text: '', error: null }
        const update = (changes: Partial<AskRun>) => {
            if (signal.aborted) return
            run = { ...run, ...changes }
            setRun(askId, run)
        }
        const handleFound = (found: AskFound) => update({ found })
        const handleDelta = (text: string) => update({ text: run.text + text })
        setRun(askId, run)

        try {
            if (isNew) {
                await askApi.add(askId, scope)
                void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.ASKS })
            }
            signal.throwIfAborted()
            const answer =
                choice.provider === LOCAL_PROVIDER
                    ? await askLocal(request, signal, handleFound, handleDelta)
                    : await askApi.ask(askId, { content: question, ...choice }, { signal, onFound: handleFound, onDelta: handleDelta })
            if (answer === null) throw new ApiError('INVALID_RESPONSE')
            if (run.found?.usedVectors === false) plainAnswers.add(answer.id)
            await keep(askId, question, answer)
            if (controllers.get(askId) === controller) setRun(askId, null)
        } catch (error) {
            update({ error })
        } finally {
            if (controllers.get(askId) === controller) controllers.delete(askId)
        }
    }

    /** Stops an answer or puts a failed question away. The hub keeps nothing of either. */
    const cancel = (askId: string) => {
        controllers.get(askId)?.abort()
        controllers.delete(askId)
        setRun(askId, null)
    }

    return {
        ask,
        cancel,
        getRun: (askId: string) => runs.get(askId) ?? null,
        isPlain: (messageId: string) => plainAnswers.has(messageId),
        cancelAll: () => [...controllers.keys()].forEach(cancel),
        subscribe: (listener: () => void) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
    }
}

export type AskRuns = ReturnType<typeof createAskRuns>
