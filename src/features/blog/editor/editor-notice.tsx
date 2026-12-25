import type { FC } from 'react'
import { ActionAlert, type ActionAlertProps } from '@shared/ui/action-alert'

type EditorNoticeProps = Required<Pick<ActionAlertProps, 'icon' | 'title' | 'description' | 'actions'>> & {
    slot: string
    variant: 'destructive' | 'warning' | 'info'
}

export const EditorNotice: FC<EditorNoticeProps> = ({ slot, ...alertProps }) => (
    <div data-slot={slot} className='shrink-0 border-b border-border bg-background p-3 sm:px-3.5'>
        <ActionAlert {...alertProps} />
    </div>
)
