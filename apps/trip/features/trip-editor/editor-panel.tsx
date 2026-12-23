import type { FC, PropsWithChildren, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { SectionBar, type SectionBarProps } from '@/shared/ui/section-bar'

type EditorPanelProps = PropsWithChildren<
    Pick<SectionBarProps, 'title' | 'description' | 'count'> & {
        action?: ReactNode
        contentClassName?: string
    }
>

export const EditorPanel: FC<EditorPanelProps> = ({ title, description, count, action, contentClassName, children }) => (
    <section className='flex flex-col gap-px bg-seam'>
        <SectionBar title={title} description={description} count={count}>
            {action}
        </SectionBar>
        <div className='bg-card px-3 py-4'>
            <div className={cn('flex flex-col gap-4', contentClassName)}>{children}</div>
        </div>
    </section>
)
