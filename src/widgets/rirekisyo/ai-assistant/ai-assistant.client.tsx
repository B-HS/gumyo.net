'use client'

import { type FC, useState } from 'react'
import { AiChatOpenButton } from '@features/rirekisyo/ai-chat-sheet/ai-chat-open-button'
import { AiChatSheet } from '@features/rirekisyo/ai-chat-sheet/ai-chat-sheet'
import { useDocumentAiConversation } from '@widgets/rirekisyo/ai-assistant/use-document-ai-conversation'

/**
 * AI assistant of the signed-in screens. Mount it once in the shell, so moving to another document keeps the conversation.
 * Without a working connection there is no button. A sheet that is already open stays and says so.
 */
export const AiAssistant: FC = () => {
    const [isOpen, setIsOpen] = useState(false)
    const conversation = useDocumentAiConversation({ isOpen })

    return (
        <>
            {conversation.providers.length > 0 ? <AiChatOpenButton onOpen={() => setIsOpen(true)} /> : null}
            <AiChatSheet {...conversation} isOpen={isOpen} onOpenChange={setIsOpen} />
        </>
    )
}
