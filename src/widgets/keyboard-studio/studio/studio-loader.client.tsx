'use client'

import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { StudioSkeleton } from '@widgets/keyboard-studio/studio/studio-skeleton'

const LazyStudio = dynamic(() => import('@widgets/keyboard-studio/studio/studio').then(({ Studio }) => Studio), {
    ssr: false,
    loading: () => <StudioSkeleton />,
})

/** Loads the studio in the browser only, which keeps the 3D viewer, the code editor and the footprint data out of the first bundle. */
export const StudioLoader: FC = () => <LazyStudio />
