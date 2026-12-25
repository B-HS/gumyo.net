import type { FC } from 'react'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

export const DocumentLoading: FC = () => (
    <p role='status' className='flex min-h-72 flex-1 items-center justify-center text-sm text-muted-foreground'>
        {RIREKISYO_MESSAGES.common.loading}
    </p>
)
