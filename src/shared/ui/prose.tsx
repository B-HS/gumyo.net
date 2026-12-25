import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { PROSE_CLASS_NAME } from '@shared/constants/prose-class-name'

export type ProseProps = ComponentProps<'div'>

export const Prose: FC<ProseProps> = ({ className, ...props }) => <div data-slot='prose' className={cn(PROSE_CLASS_NAME, className)} {...props} />
