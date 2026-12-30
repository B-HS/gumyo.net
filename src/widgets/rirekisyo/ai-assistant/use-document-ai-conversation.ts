'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { japaneseResumeContentsQueryOptions } from '@entities/japanese-resume/japanese-resume.query'
import { AI_FEATURE_KEY, createDocumentInstructions } from '@entities/rirekisyo/ai/ai-context'
import { getAiFailureMessage } from '@entities/rirekisyo/ai/get-ai-failure-message'
import { useAiConversation } from '@features/ai-chat/use-ai-conversation'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { ai } = RIREKISYO_MESSAGES

/** Keeps the conversation about the documents until the page is loaded again. The documents are read as soon as the sheet is open. */
export const useDocumentAiConversation = ({ isOpen }: { isOpen: boolean }) => {
    const queryClient = useQueryClient()
    const conversation = useAiConversation({
        isOpen,
        featureKey: AI_FEATURE_KEY,
        readInstructions: async () => createDocumentInstructions(await queryClient.fetchQuery(japaneseResumeContentsQueryOptions())),
        getErrorMessage: getAiFailureMessage,
        toContextFailure: () => ({ title: ai.answerFailed, description: ai.documentsFailed }),
        answerFailureTitle: ai.answerFailed,
        modelsRefreshedMessage: ai.modelsRefreshed,
        onFailure: ({ description }) => toast.error(description),
    })
    useQuery({ ...japaneseResumeContentsQueryOptions(), enabled: isOpen && conversation.providers.length > 0 })

    return conversation
}
