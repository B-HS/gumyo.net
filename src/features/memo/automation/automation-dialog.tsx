'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import type { Automation } from '@entities/memo/automation/automation.schema'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { AutomationForm } from '@features/memo/automation/automation-form'
import { createRowsTrigger } from '@features/memo/automation/trigger-fields'
import { useAutomationCommands } from '@features/memo/automation/use-automation-commands'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type AutomationDialogProps = {
    /** `null` is for a new one. */
    automation: Automation | null
    /** The memo that a button stands in, or the database. */
    pageId: string
    /** Whose rows it is about. Without one it is a button in the text of a memo. */
    source: MemoSource | undefined
    onSaved?: (automation: Automation) => void
    onOpenChange: (isOpen: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
}

const getTitleKey = (isNew: boolean, isButton: boolean) => {
    if (isButton) return isNew ? ('buttonNew' as const) : ('buttonEdit' as const)
    return isNew ? ('automationNew' as const) : ('automationEdit' as const)
}

/** Makes a button or an automation, or changes one. */
export const AutomationDialog: FC<AutomationDialogProps> = ({ automation, pageId, source, onSaved, onOpenChange, onCloseAutoFocus }) => {
    const nameRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo.automation')
    const { add, change } = useAutomationCommands()

    const isNew = automation === null
    const trigger = automation?.trigger ?? (source === undefined ? { type: 'button' as const } : createRowsTrigger())

    const save = async (content: Pick<Automation, 'name' | 'trigger' | 'actions'>) => {
        const place = source === undefined ? { pageId, sourceId: null } : { pageId: null, sourceId: source.id }
        const saved = isNew ? await add({ ...place, viewId: null, ...content }) : await change(automation.id, content)
        if (saved === null) return false
        onSaved?.(saved)
        return true
    }

    return (
        <SubmitDialog
            slot='automation-dialog'
            open
            title={t(getTitleKey(isNew, trigger.type === 'button'))}
            initialFocusRef={nameRef}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={onCloseAutoFocus}>
            {({ isPending, submit }) => (
                <AutomationForm
                    initial={{ name: automation?.name ?? '', trigger, actions: automation?.actions ?? [] }}
                    source={source}
                    submitLabel={t(isNew ? 'add' : 'save')}
                    nameRef={nameRef}
                    isPending={isPending}
                    onSubmit={(content) => submit(save(content))}
                />
            )}
        </SubmitDialog>
    )
}
