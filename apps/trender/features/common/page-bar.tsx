import type { FC, PropsWithChildren } from 'react'
import { RevalidateButton } from '@features/common/revalidate-button'

type PageBarProps = PropsWithChildren<{ title: string; revalidatePath: string; revalidateTags?: string[] }>

export const PageBar: FC<PageBarProps> = ({ title, revalidatePath, revalidateTags, children }) => (
    <div className='flex h-sub-bar shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-b border-border bg-background'>
        <h1 className='flex shrink-0 items-center border-e border-border px-3 text-xs font-semibold'>{title}</h1>
        {children}
        <div className='ms-auto flex shrink-0 border-s border-border'>
            <RevalidateButton path={revalidatePath} tags={revalidateTags} />
        </div>
    </div>
)
