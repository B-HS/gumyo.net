import type { FC, ReactNode } from 'react'
import { EmptyState } from '@shared/ui/empty-state'

type PreviewStageProps = { picture: ReactNode | null }

export const PreviewStage: FC<PreviewStageProps> = ({ picture }) => (
    <section aria-label='Preview' className='p-5'>
        <div className='sp-reticle min-h-42 grid-cols-[minmax(0,1fr)] overflow-hidden p-6'>
            {picture ?? <EmptyState size='inline' title='Nothing selected' className='bg-transparent' />}
        </div>
    </section>
)
