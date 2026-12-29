'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { findFreeName, listProperties } from '@entities/memo/database/database-parts'
import { type MemoProperty, type MemoSource, SHIFTS, type SourceDependencies, type SourceTasks } from '@entities/memo/database/database.schema'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SwitchField } from '@shared/ui/switch-field'

type RowLinksDialogProps = { source: MemoSource; onOpenChange: (isOpen: boolean) => void }

type RowLinksFormProps = {
    source: MemoSource
    firstRef: RefObject<HTMLSelectElement | null>
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}

const NOTHING = ''
const NEW = 'new'

const RowLinksForm: FC<RowLinksFormProps> = ({ source, firstRef, isPending, onSubmit }) => {
    const id = useId()
    const { settings } = source
    const [parentId, setParentId] = useState(settings.parentId ?? NOTHING)
    const [relationId, setRelationId] = useState(settings.dependencies?.relationId ?? NOTHING)
    const [dependencies, setDependencies] = useState<Omit<SourceDependencies, 'relationId'>>({
        dateId: NOTHING,
        shift: 'never',
        skipsWeekends: false,
        ...settings.dependencies,
    })
    const [tasks, setTasks] = useState<SourceTasks>(settings.tasks ?? { statusId: NOTHING })

    const t = useTranslations('memo')
    const { addProperty, changeSettings } = useStructureCommands()

    const properties = listProperties(source)
    const own = properties.filter(({ type, config }) => type === 'relation' && config.relation?.sourceId === source.id)
    const dates = properties.filter(({ type }) => type === 'date')
    const statuses = properties.filter(({ type }) => type === 'status' || type === 'checkbox')
    const people = properties.filter(({ type }) => type === 'person')
    const dateId = dates.some((date) => date.id === dependencies.dateId) ? dependencies.dateId : (dates[0]?.id ?? NOTHING)

    const listChoices = (found: readonly MemoProperty[]) => found.map((property) => ({ value: property.id, label: property.name }))
    const none = { value: NOTHING, label: t('database.linkNone') }
    const added = { value: NEW, label: t('database.linkNew') }

    /** Resolves to the source with a new relation to itself that both sides show, or to `null` when it did not work. */
    const addRelation = (to: MemoSource, propertyId: string, names: { name: string; mirror: string }, isSingle: boolean) =>
        addProperty(to.id, {
            id: propertyId,
            name: findFreeName(to, names.name),
            type: 'relation',
            config: { relation: { sourceId: source.id }, ...(isSingle ? { isSingle: true } : {}) },
            mirror: { name: findFreeName(to, names.mirror) },
        })

    const save = async () => {
        const [newParentId, newRelationId] = [crypto.randomUUID(), crypto.randomUUID()]
        const withParent =
            parentId === NEW
                ? await addRelation(source, newParentId, { name: t('database.parentProperty'), mirror: t('database.partsProperty') }, true)
                : source
        if (withParent === null) return false
        const withBoth =
            relationId === NEW
                ? await addRelation(withParent, newRelationId, { name: t('database.blockerProperty'), mirror: t('database.waitingProperty') }, false)
                : withParent
        if (withBoth === null) return false
        const chosenParentId = parentId === NEW ? newParentId : parentId
        const chosenRelationId = relationId === NEW ? newRelationId : relationId
        const changed = await changeSettings(withBoth, {
            parentId: chosenParentId === NOTHING ? undefined : chosenParentId,
            dependencies: chosenRelationId === NOTHING ? undefined : { ...dependencies, relationId: chosenRelationId, dateId },
            tasks:
                tasks.statusId === NOTHING
                    ? undefined
                    : { statusId: tasks.statusId, dateId: tasks.dateId || undefined, personId: tasks.personId || undefined },
        })
        return changed !== null
    }

    return (
        <DialogForm
            submitLabel={t('webhookSave')}
            cancelLabel={t('cancel')}
            canSubmit={relationId === NOTHING || dateId !== NOTHING}
            isPending={isPending}
            onSubmit={() => onSubmit(save())}>
            <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                <FormField label={t('database.parts')} htmlFor={`${id}-parent`} hint={t('database.partsHint')}>
                    <OptionSelect
                        ref={firstRef}
                        id={`${id}-parent`}
                        aria-describedby={`${id}-parent-hint`}
                        options={[none, ...listChoices(own.filter(({ config }) => config.isSingle === true)), added]}
                        value={parentId}
                        onValueChange={setParentId}
                    />
                </FormField>
                <FormField
                    label={t('database.dependencies')}
                    htmlFor={`${id}-relation`}
                    hint={t(dates.length === 0 ? 'database.dependenciesNeedDate' : 'database.dependenciesHint')}>
                    <OptionSelect
                        id={`${id}-relation`}
                        aria-describedby={`${id}-relation-hint`}
                        disabled={dates.length === 0}
                        options={[none, ...listChoices(own.filter(({ config }) => config.isSingle !== true)), added]}
                        value={relationId}
                        onValueChange={setRelationId}
                    />
                </FormField>
                {relationId === NOTHING ? null : (
                    <div className='flex flex-col gap-4 border-s border-border ps-4'>
                        <FormField label={t('database.dateProperty')} htmlFor={`${id}-date`}>
                            <OptionSelect
                                id={`${id}-date`}
                                options={listChoices(dates)}
                                value={dateId}
                                onValueChange={(next) => setDependencies({ ...dependencies, dateId: next })}
                            />
                        </FormField>
                        <FormField label={t('database.shift')} htmlFor={`${id}-shift`}>
                            <OptionSelect
                                id={`${id}-shift`}
                                options={SHIFTS.map((shift) => ({ value: shift, label: t(`database.shiftOption.${shift}`) }))}
                                value={dependencies.shift}
                                onValueChange={(shift) => setDependencies({ ...dependencies, shift })}
                            />
                        </FormField>
                        {dependencies.shift === 'never' ? null : (
                            <SwitchField
                                id={`${id}-weekends`}
                                label={t('database.skipsWeekends')}
                                checked={dependencies.skipsWeekends}
                                onCheckedChange={(skipsWeekends) => setDependencies({ ...dependencies, skipsWeekends })}
                            />
                        )}
                    </div>
                )}
                <FormField
                    label={t('tasks')}
                    htmlFor={`${id}-status`}
                    hint={t(statuses.length === 0 ? 'database.tasksNeedStatus' : 'database.tasksHint')}>
                    <OptionSelect
                        id={`${id}-status`}
                        aria-describedby={`${id}-status-hint`}
                        disabled={statuses.length === 0}
                        options={[none, ...listChoices(statuses)]}
                        value={tasks.statusId}
                        onValueChange={(statusId) => setTasks({ ...tasks, statusId })}
                    />
                </FormField>
                {tasks.statusId === NOTHING ? null : (
                    <div className='flex flex-col gap-4 border-s border-border ps-4'>
                        <FormField label={t('database.taskDate')} htmlFor={`${id}-task-date`}>
                            <OptionSelect
                                id={`${id}-task-date`}
                                options={[{ value: NOTHING, label: t('database.taskDateNone') }, ...listChoices(dates)]}
                                value={tasks.dateId ?? NOTHING}
                                onValueChange={(next) => setTasks({ ...tasks, dateId: next })}
                            />
                        </FormField>
                        <FormField label={t('database.taskPerson')} htmlFor={`${id}-task-person`}>
                            <OptionSelect
                                id={`${id}-task-person`}
                                options={[{ value: NOTHING, label: t('database.taskPersonNone') }, ...listChoices(people)]}
                                value={tasks.personId ?? NOTHING}
                                onValueChange={(personId) => setTasks({ ...tasks, personId })}
                            />
                        </FormField>
                    </div>
                )}
            </div>
        </DialogForm>
    )
}

/** Which rows are parts of others, which have to wait for others, and whether the rows are tasks. */
export const RowLinksDialog: FC<RowLinksDialogProps> = ({ source, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog slot='row-links-dialog' open title={t('database.rowLinks')} initialFocusRef={firstRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <RowLinksForm source={source} firstRef={firstRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}
