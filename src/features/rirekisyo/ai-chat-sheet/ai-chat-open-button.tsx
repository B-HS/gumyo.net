import { MessageSquare } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

/** Button that floats over every screen. It is never printed with a document. */
export const AiChatOpenButton: FC<{ onOpen: () => void }> = ({ onOpen }) => (
    <Button
        size='icon-lg'
        aria-label={RIREKISYO_MESSAGES.ai.open}
        aria-haspopup='dialog'
        className='fixed right-6 bottom-6 z-40 size-10 print:hidden'
        onClick={onOpen}>
        <MessageSquare aria-hidden='true' className='size-5' />
    </Button>
)
