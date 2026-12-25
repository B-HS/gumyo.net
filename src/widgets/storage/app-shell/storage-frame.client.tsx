'use client'

import type { FC, PropsWithChildren } from 'react'
import { StoragePageScrollTools } from '@widgets/storage/app-shell/page-scroll-tools.client'
import { StorageHeader } from '@widgets/storage/site-header/storage-header.client'

export const StorageFrame: FC<PropsWithChildren> = ({ children }) => (
    <div className='flex min-h-dvh flex-col'>
        <StorageHeader />
        {children}
        <StoragePageScrollTools />
    </div>
)
