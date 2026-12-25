import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { EmptyState } from '@shared/ui/empty-state'

export type WebglNoticeProps = { className?: string }

export const WebglNotice: FC<WebglNoticeProps> = ({ className }) => (
    <EmptyState
        title='The 3D preview needs WebGL'
        description='Turn on hardware acceleration or try another browser. Downloads still work.'
        className={cn('bg-sidebar', className)}
    />
)
