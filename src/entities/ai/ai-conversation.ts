import type { AiChatMessage } from '@entities/ai/ai.type'

export type AiConversationMessage = { id: string; role: 'user' | 'assistant'; content: string }

/** Longest message that the hub takes. */
export const AI_MESSAGE_MAX_LENGTH = 100_000

const REQUEST_MAX_MESSAGES = 100

/**
 * Puts the instructions before the conversation. The hub takes 100 messages, so the oldest ones of the conversation are left out.
 * Only the beginning of a message that is too long for the hub is sent. The screen keeps all of it.
 * What remains begins with a question, because some providers refuse a conversation that begins with an answer.
 */
export const createAiRequestMessages = (instructions: readonly string[], conversation: readonly AiConversationMessage[]): AiChatMessage[] => {
    const recent = conversation.filter(({ content }) => content.trim() !== '').slice(-Math.max(REQUEST_MAX_MESSAGES - instructions.length, 1))
    const firstQuestionIndex = Math.max(
        recent.findIndex(({ role }) => role === 'user'),
        0,
    )

    return [
        ...instructions.map((content) => ({ role: 'system' as const, content })),
        ...recent.slice(firstQuestionIndex).map(({ role, content }) => ({ role, content: content.slice(0, AI_MESSAGE_MAX_LENGTH).toWellFormed() })),
    ]
}

/** Adds a piece of the answer. The first piece begins a new message with `answerId`. */
export const appendAnswer = (messages: readonly AiConversationMessage[], delta: string, answerId: string): AiConversationMessage[] =>
    messages.some(({ id }) => id === answerId)
        ? messages.map((message) => (message.id === answerId ? { ...message, content: message.content + delta } : message))
        : [...messages, { id: answerId, role: 'assistant', content: delta }]
