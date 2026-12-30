'use client'

import { ArrowDown, ArrowUp, Ellipsis, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import type { ActionType, AutomationAction, AutomationChanges, AutomationTrigger, GivenValue } from '@entities/memo/automation/automation.schema'
import {
    type AutomationKind,
    cleanValues,
    createAction,
    isActionReady,
    isTriggerReady,
    listActionTypes,
} from '@entities/memo/automation/automation-draft'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoRowFilter, MemoSource } from '@entities/memo/database/database.schema'
import { identifyProperties, nameProperties } from '@entities/memo/database/formula-text'
import { pickCompleteRules } from '@entities/memo/database/row-rule-fields'
import { ACTION_ICON } from '@features/memo/automation/action-icon.constant'
import { ActionFields } from '@features/memo/automation/action-fields'
import { createRowsTrigger, createTimeTrigger, RowsTriggerFields, TimeTriggerFields } from '@features/memo/automation/trigger-fields'
import { toBodyLink } from '@features/memo/body-schema/body-link'
import { useMe } from '@features/memo/database/use-me'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { ActionMenu } from '@shared/ui/action-menu'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type AutomationContent = Required<Pick<AutomationChanges, 'name' | 'trigger' | 'actions'>>

type AutomationFormProps = {
    initial: AutomationContent
    /** Whose rows it is about. Without one it is a button in the text of a memo. */
    source: MemoSource | undefined
    submitLabel: string
    nameRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (content: AutomationContent) => void
}

type DraftAction = { id: string; action: AutomationAction }

const NAME_MAX_LENGTH = 100
const MAX_ACTIONS = 20

const createDraft = (action: AutomationAction): DraftAction => ({ id: crypto.randomUUID(), action })

const canOpen = (action: AutomationAction) => action.type !== 'open' || toBodyLink(action.address.trim(), window.location.origin) !== null

/** Changes the formulas of an action, wherever they are. */
const rewriteFormulas = (action: AutomationAction, rewrite: (expression: string) => string): AutomationAction => {
    if (!('values' in action)) return action
    const change = (given: GivenValue): GivenValue =>
        given !== null && 'formula' in given && typeof given.formula === 'string' ? { formula: rewrite(given.formula) } : given
    return { ...action, values: Object.fromEntries(Object.entries(action.values).map(([id, given]) => [id, change(given)])) }
}

/** The same window for buttons and automations: what it waits for, and below that one action after the other. */
export const AutomationForm: FC<AutomationFormProps> = ({ initial, source, submitLabel, nameRef, isPending, onSubmit }) => {
    const id = useId()
    const { sources } = useMemoState()
    const [name, setName] = useState(initial.name)
    const [trigger, setTrigger] = useState<AutomationTrigger>(initial.trigger)
    const [drafts, setDrafts] = useState<readonly DraftAction[]>(() =>
        initial.actions.map((action) => createDraft(rewriteFormulas(action, (expression) => nameProperties(expression, sources)))),
    )

    const t = useTranslations('memo.automation')
    const tMemo = useTranslations('memo')
    const calendar = useMemoCalendar()
    const me = useMe()

    const isButton = trigger.type === 'button'
    const kind: AutomationKind = { trigger: trigger.type, isOfRows: source !== undefined }
    const types = listActionTypes(kind)
    const isEveryActionPossible = drafts.every(({ action }) => types.includes(action.type))

    const change = (draftId: string, action: AutomationAction) =>
        setDrafts((former) => former.map((draft) => (draft.id === draftId ? { id: draftId, action } : draft)))

    const move = (index: number, to: number) => {
        const moved = drafts[index]
        if (moved !== undefined) setDrafts(drafts.toSpliced(index, 1).toSpliced(to, 0, moved))
    }

    const finishFilter = (filter: MemoRowFilter, of: MemoSource) => pickCompleteRules(filter, { properties: listProperties(of), calendar, me })

    const finishTrigger = (): AutomationTrigger => {
        if (trigger.type !== 'rows' || source === undefined) return trigger
        const filter = finishFilter(trigger.filter ?? { match: 'all', conditions: [] }, source)
        return {
            ...trigger,
            propertyIds: trigger.on.includes('edited') ? trigger.propertyIds : [],
            filter: filter.conditions.length === 0 ? null : filter,
        }
    }

    const finishAction = (action: AutomationAction): AutomationAction => {
        const written = source === undefined ? action : rewriteFormulas(action, (expression) => identifyProperties(expression, source))
        const cleaned = 'values' in written ? { ...written, values: cleanValues(written.values) } : written
        const target = cleaned.type === 'edit_rows' ? sources.get(cleaned.sourceId) : undefined
        return cleaned.type === 'edit_rows' && target !== undefined ? { ...cleaned, filter: finishFilter(cleaned.filter, target) } : cleaned
    }

    const menuItems = (draftId: string, index: number) => [
        ...(index === 0 ? [] : [{ key: 'up', label: t('moveUp'), icon: <ArrowUp aria-hidden='true' />, onSelect: () => move(index, index - 1) }]),
        ...(index === drafts.length - 1
            ? []
            : [{ key: 'down', label: t('moveDown'), icon: <ArrowDown aria-hidden='true' />, onSelect: () => move(index, index + 1) }]),
        {
            key: 'remove',
            label: t('actionRemove'),
            icon: <Trash2 aria-hidden='true' />,
            isDestructive: true,
            onSelect: () => setDrafts(drafts.filter((other) => other.id !== draftId)),
        },
    ]

    return (
        <DialogForm
            submitLabel={submitLabel}
            cancelLabel={tMemo('cancel')}
            canSubmit={
                name.trim() !== '' &&
                isTriggerReady(trigger) &&
                drafts.length > 0 &&
                isEveryActionPossible &&
                drafts.every(({ action }) => isActionReady(action) && canOpen(action))
            }
            isPending={isPending}
            onSubmit={() => onSubmit({ name: name.trim(), trigger: finishTrigger(), actions: drafts.map(({ action }) => finishAction(action)) })}>
            <ScrollFrame contentClassName='flex flex-col'>
                <div className='border-b border-border p-4'>
                    <FormField label={t(isButton ? 'buttonName' : 'name')} htmlFor={`${id}-name`}>
                        <Input
                            ref={nameRef}
                            id={`${id}-name`}
                            autoComplete='off'
                            maxLength={NAME_MAX_LENGTH}
                            value={name}
                            onChange={({ target }) => setName(target.value)}
                        />
                    </FormField>
                </div>
                <section aria-labelledby={`${id}-when`} className='flex flex-col gap-4 border-b border-border p-4'>
                    <h3 id={`${id}-when`} className='text-2xs leading-4 text-muted-foreground'>
                        {t('when')}
                    </h3>
                    {isButton ? (
                        <p className='text-xs leading-4'>{t(source === undefined ? 'whenPressed' : 'whenRowPressed')}</p>
                    ) : (
                        <SegmentedControl
                            aria-label={t('when')}
                            options={[
                                { value: 'rows', label: t('triggerRows') },
                                { value: 'time', label: t('triggerTime') },
                            ]}
                            value={trigger.type}
                            onChange={(next) => next !== trigger.type && setTrigger(next === 'time' ? createTimeTrigger() : createRowsTrigger())}
                            isFullWidth
                        />
                    )}
                    {trigger.type === 'rows' && source !== undefined ? (
                        <RowsTriggerFields trigger={trigger} source={source} onChange={setTrigger} />
                    ) : null}
                    {trigger.type === 'time' ? <TimeTriggerFields trigger={trigger} onChange={setTrigger} /> : null}
                </section>
                <section aria-labelledby={`${id}-what`} className='flex flex-col'>
                    <h3 id={`${id}-what`} className='px-4 pt-4 pb-2 text-2xs leading-4 text-muted-foreground'>
                        {t('what')}
                    </h3>
                    <ol className='flex flex-col'>
                        {drafts.map(({ id: draftId, action }, index) => {
                            const Icon = ACTION_ICON[action.type]
                            return (
                                <li key={draftId} data-slot='automation-action' className='flex flex-col border-t border-border'>
                                    <div className='flex h-10 items-center gap-2 bg-muted/30 ps-4 pe-2'>
                                        <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                                        <span className='min-w-0 flex-1 truncate text-xs leading-normal font-medium'>
                                            {t(`action.${action.type}`)}
                                        </span>
                                        <ActionMenu
                                            trigger={
                                                <Button
                                                    type='button'
                                                    variant='ghost'
                                                    size='icon-sm'
                                                    aria-label={t('actionMenu', { position: index + 1 })}>
                                                    <Ellipsis aria-hidden='true' />
                                                </Button>
                                            }
                                            items={menuItems(draftId, index)}
                                        />
                                    </div>
                                    <div className='flex flex-col gap-4 p-4'>
                                        {types.includes(action.type) ? (
                                            <ActionFields action={action} kind={kind} rowSource={source} onChange={(next) => change(draftId, next)} />
                                        ) : (
                                            <p role='alert' className='text-2xs leading-4 text-destructive'>
                                                {t('actionImpossible')}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            )
                        })}
                    </ol>
                    {drafts.length < MAX_ACTIONS ? (
                        <div className='flex h-10 items-center border-t border-border px-2'>
                            <ActionMenu
                                align='start'
                                trigger={
                                    <Button type='button' variant='ghost' size='sm'>
                                        <Plus aria-hidden='true' />
                                        {t('actionAdd')}
                                    </Button>
                                }
                                items={types.map((type: ActionType) => {
                                    const Icon = ACTION_ICON[type]
                                    return {
                                        key: type,
                                        label: t(`action.${type}`),
                                        icon: <Icon aria-hidden='true' />,
                                        onSelect: () => setDrafts([...drafts, createDraft(createAction(type, source?.id ?? null))]),
                                    }
                                })}
                            />
                        </div>
                    ) : null}
                </section>
            </ScrollFrame>
        </DialogForm>
    )
}
