import {
    Archive,
    Bell,
    CircleHelp,
    ExternalLink,
    FilePlus,
    ListPlus,
    type LucideIcon,
    PenLine,
    TextCursorInput,
    Webhook,
    SquarePen,
} from 'lucide-react'
import type { ActionType } from '@entities/memo/automation/automation.schema'

export const ACTION_ICON: Readonly<Record<ActionType, LucideIcon>> = {
    set_values: PenLine,
    archive: Archive,
    add_row: ListPlus,
    edit_rows: SquarePen,
    add_page: FilePlus,
    notify: Bell,
    webhook: Webhook,
    confirm: CircleHelp,
    open: ExternalLink,
    insert: TextCursorInput,
}
