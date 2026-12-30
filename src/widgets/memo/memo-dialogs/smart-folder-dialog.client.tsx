'use client'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { createCondition, isConditionComplete } from '@entities/memo/filter/condition-fields'
import { type MemoFilter, readCondition } from '@entities/memo/filter/filter.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listTags } from '@entities/memo/tag/tag-list'
import { ConditionRow } from '@features/memo/condition-editor/condition-row'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useSmartPages } from '@features/memo/smart-folder/use-smart-pages'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { createListHref } from '@shared/memo/lib/memo-route'
import { CountText } from '@shared/ui/count-text'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import type { SmartFolderDraft } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type SmartFolderDialogProps = {
    /** The folder to change, or `null` for a new one. */
    folder: MemoPage | null
    draft: SmartFolderDraft
    onOpenChange: (isOpen: boolean) => void
}

type SmartFolderFormProps = SmartFolderDialogProps & { nameRef: RefObject<HTMLInputElement | null>; onDone: () => void }

type DraftRule = { id: string; rule: unknown }

const SEVERAL = 2

const createRule = (rule: unknown): DraftRule => ({ id: crypto.randomUUID(), rule })

const isRuleComplete = ({ rule }: DraftRule) => {
    const condition = readCondition(rule)
    return condition === null || isConditionComplete(condition)
}

const SmartFolderForm: FC<SmartFolderFormProps> = ({ folder, draft, nameRef, onDone }) => {
    const [name, setName] = useState(draft.name)
    const [match, setMatch] = useState(draft.filter.match)
    const [rules, setRules] = useState<readonly DraftRule[]>(() => draft.filter.conditions.map(createRule))
    const nameId = useId()

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { createSmartFolder, changeSmartFolder } = useMemoCommands()

    const filter: MemoFilter = { match, conditions: rules.map(({ rule }) => rule) }
    const isComplete = rules.length > 0 && rules.every(isRuleComplete)
    const { pages: found, status } = useSmartPages(isComplete ? filter : null, { isLocalOnly: true })
    const tags = listTags(pages)

    const handleSubmit = () => {
        const title = name.trim()
        if (folder === null) openHref(createListHref({ type: 'folder', folderId: createSmartFolder(title, filter) }))
        else changeSmartFolder(folder, title, filter)
        onDone()
    }

    return (
        <DialogForm
            submitLabel={t('smartFolderSubmit')}
            cancelLabel={t('cancel')}
            canSubmit={isComplete && name.trim() !== ''}
            onSubmit={handleSubmit}>
            <ScrollFrame>
                <div className='border-b border-border p-4'>
                    <FormField label={t('smartFolderName')} htmlFor={nameId}>
                        <Input
                            ref={nameRef}
                            id={nameId}
                            autoComplete='off'
                            value={name}
                            maxLength={TITLE_MAX_LENGTH}
                            onChange={(event) => setName(event.target.value)}
                        />
                    </FormField>
                </div>
                {rules.length >= SEVERAL ? (
                    <div className='border-b border-border px-4 py-2.5'>
                        <SegmentedControl
                            aria-label={t('conditionMatch')}
                            options={[
                                { value: 'all', label: t('conditionMatchAll') },
                                { value: 'any', label: t('conditionMatchAny') },
                            ]}
                            value={match}
                            onChange={setMatch}
                            isFullWidth
                        />
                    </div>
                ) : null}
                <ul aria-label={t('searchConditions')}>
                    {rules.map(({ id, rule }) => (
                        <ConditionRow
                            key={id}
                            condition={readCondition(rule)}
                            tags={tags}
                            onChange={(condition) => setRules(rules.map((other) => (other.id === id ? { id, rule: condition } : other)))}
                            onRemove={() => setRules(rules.filter((other) => other.id !== id))}
                        />
                    ))}
                </ul>
                <div className='flex h-10 items-center justify-between gap-3 px-2'>
                    <Button type='button' variant='ghost' size='sm' onClick={() => setRules([...rules, createRule(createCondition('editedAt'))])}>
                        <Plus aria-hidden='true' />
                        {t('conditionAdd')}
                    </Button>
                    {isComplete && status === 'ready' ? (
                        <span role='status' className='px-2'>
                            <CountText label={t('smartFolderMatching')} value={found.length} unit={t('searchFoundUnit')} />
                        </span>
                    ) : null}
                </div>
            </ScrollFrame>
        </DialogForm>
    )
}

/** Names a smart folder and says which memos are in it. */
export const SmartFolderDialog: FC<SmartFolderDialogProps> = (props) => {
    const nameRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog
            slot='smart-folder-dialog'
            open
            title={t(props.folder === null ? 'smartFolderCreate' : 'smartFolderEdit')}
            description={t('smartFolderDescription')}
            initialFocusRef={nameRef}
            onOpenChange={props.onOpenChange}>
            {() => <SmartFolderForm {...props} nameRef={nameRef} onDone={() => props.onOpenChange(false)} />}
        </SubmitDialog>
    )
}
