import type { FC, PropsWithChildren } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'

const EditorLayout: FC<PropsWithChildren> = async ({ children }) => {
    await requireHubAdmin()

    return (
        <>
            <main className='flex flex-1 flex-col'>{children}</main>
            <GoToTopRail className='md:hidden' />
        </>
    )
}

export default EditorLayout
