import type { FC, ReactNode } from 'react'
import { SectionBar, type SectionBarProps } from '@/shared/ui/section-bar'

type EditorToolbarProps = Pick<SectionBarProps, 'title' | 'description' | 'count'> & {
    action?: ReactNode
}

export const EditorToolbar: FC<EditorToolbarProps> = ({ action, ...props }) => <SectionBar {...props}>{action}</SectionBar>
