'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { findFreeName, listProperties } from '@entities/memo/database/database-parts'
import {
    type MemoProperty,
    type MemoSource,
    SHIFTS,
    type SourceDependencies,
    type SourceSprints,
    type SourceTasks,
} from '@entities/memo/database/database.schema'
import { listSprintRelations } from '@entities/memo/database/sprints'
import { useSprintCommands } from '@features/memo/database/use-sprint-commands'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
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

    const [sprints, setSprints] = useState<SourceSprints>(settings.sprints ?? { relationId: NOTHING, dateId: NOTHING, statusId: NOTHING })

    const t = useTranslations('memo')
    const { sources } = useMemoState()
    const { addProperty, changeSettings } = useStructureCommands()
    const { makeSprints } = useSprintCommands()

    const properties = listProperties(source)
    const own = properties.filter(({ type, config }) => type === 'relation' && config.relation?.sourceId === source.id)
    const dates = properties.filter(({ type }) => type === 'date')
    const statuses = properties.filter(({ type }) => type === 'status' || type === 'checkbox')
    const people = properties.filter(({ type }) => type === 'person')
    const dateId = dates.some((date) => date.id === dependencies.dateId) ? dependencies.dateId : (dates[0]?.id ?? NOTHING)

    const listChoices = (found: readonly MemoProperty[]) => found.map((property) => ({ value: property.id, label: property.name }))
    const sprintRelations = listSprintRelations(source, sources)
    const sprintSource = sources.get(sprintRelations.find((relation) => relation.id === sprints.relationId)?.config.relation?.sourceId ?? '')
    const sprintProperties = sprintSource === undefined ? [] : listProperties(sprintSource)
    const sprintDates = sprintProperties.filter(({ type }) => type === 'date')
    const sprintStatuses = sprintProperties.filter(({ type }) => type === 'status')
    const chooseSprint = (found: readonly MemoProperty[], chosenId: string) =>
        found.some((property) => property.id === chosenId) ? chosenId : (found[0]?.id ?? NOTHING)
    const chosenSprints = {
        relationId: sprints.relationId,
        dateId: chooseSprint(sprintDates, sprints.dateId),
        statusId: chooseSprint(sprintStatuses, sprints.statusId),
    }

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
        const made = sprints.relationId === NEW ? await makeSprints(withBoth) : { source: withBoth, sprints: chosenSprints }
        if (made === null) return false
        const changed = await changeSettings(made.source, {
            sprints: made.sprints.dateId === NOTHING ? undefined : made.sprints,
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
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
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
                <FormField label={t('database.sprints')} htmlFor={`${id}-sprints`} hint={t('database.sprintsHint')}>
                    <OptionSelect
                        id={`${id}-sprints`}
                        aria-describedby={`${id}-sprints-hint`}
                        options={[none, ...listChoices(sprintRelations), { value: NEW, label: t('database.sprintsNew') }]}
                        value={sprints.relationId}
                        onValueChange={(next) => setSprints({ ...sprints, relationId: next })}
                    />
                </FormField>
                {sprintSource === undefined ? null : (
                    <div className='flex flex-col gap-4 border-s border-border ps-4'>
                        <FormField label={t('database.sprintPeriod')} htmlFor={`${id}-sprint-date`}>
                            <OptionSelect
                                id={`${id}-sprint-date`}
                                options={listChoices(sprintDates)}
                                value={chosenSprints.dateId}
                                onValueChange={(next) => setSprints({ ...sprints, dateId: next })}
                            />
                        </FormField>
                        <FormField label={t('database.sprintStatus')} htmlFor={`${id}-sprint-status`}>
                            <OptionSelect
                                id={`${id}-sprint-status`}
                                options={listChoices(sprintStatuses)}
                                value={chosenSprints.statusId}
                                onValueChange={(next) => setSprints({ ...sprints, statusId: next })}
                            />
                        </FormField>
                    </div>
                )}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Which rows are parts of others, which have to wait for others, whether the rows are tasks, and which sprints they are in. */
export const RowLinksDialog: FC<RowLinksDialogProps> = ({ source, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog slot='row-links-dialog' open title={t('database.rowLinks')} initialFocusRef={firstRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <RowLinksForm source={source} firstRef={firstRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}
