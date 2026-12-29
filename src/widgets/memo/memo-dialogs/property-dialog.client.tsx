'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import {
    DAY_FORMATS,
    type MemoProperty,
    type MemoPropertyConfig,
    type MemoSource,
    type MemoView,
    NUMBER_SHAPES,
    NUMBER_UNITS,
    PROPERTY_TYPES,
    type PropertyType,
    TIME_FORMATS,
    VISIBILITIES,
} from '@entities/memo/database/database.schema'
import { arrangeProperties } from '@entities/memo/database/database-parts'
import { createOptionDrafts, listNewOptions, listOptionSteps, type OptionStep } from '@entities/memo/database/option-draft'
import { hasOptions } from '@entities/memo/database/row-value'
import { OptionListForm } from '@features/memo/database/option-list-form'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type PropertyDialogProps = {
    source: MemoSource
    property: MemoProperty | null
    /** Shows a new property from the beginning. */
    view: MemoView | null
    onOpenChange: (isOpen: boolean) => void
}

type PropertyFormProps = Omit<PropertyDialogProps, 'onOpenChange'> & {
    nameRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}

type Conversion = { valueCount: number; lostCount: number }

const NAME_MAX_LENGTH = 100
const PREFIX_MAX_LENGTH = 10
const PREFIX_PATTERN = /[^A-Za-z0-9]/g
const FULL_BY_DEFAULT = 100
const AUTO = 'auto'
const DECIMALS = ['0', '1', '2', '3', '4'] as const
/** Each of these needs another source or a formula to begin with. */
const CONNECTED_TYPES: readonly PropertyType[] = ['title', 'relation', 'rollup', 'formula']
const FREE_TYPES = PROPERTY_TYPES.filter((type) => !CONNECTED_TYPES.includes(type))

const createStatusDrafts = (names: readonly [string, string, string]) =>
    createOptionDrafts([
        { id: crypto.randomUUID(), name: names[0], color: 'gray', group: 'todo', position: 'a0' },
        { id: crypto.randomUUID(), name: names[1], color: 'blue', group: 'in_progress', position: 'a1' },
        { id: crypto.randomUUID(), name: names[2], color: 'green', group: 'complete', position: 'a2' },
    ]).map((draft) => ({ ...draft, isNew: true }))

const isSameConfig = (left: MemoPropertyConfig, right: MemoPropertyConfig) => JSON.stringify(left) === JSON.stringify(right)

const PropertyForm: FC<PropertyFormProps> = ({ source, property, view, nameRef, isPending, onSubmit }) => {
    const id = useId()
    const [name, setName] = useState(property?.name ?? '')
    const [type, setType] = useState<PropertyType>(property?.type ?? 'text')
    const [config, setConfig] = useState<MemoPropertyConfig>(property?.config ?? {})
    const [drafts, setDrafts] = useState(() => createOptionDrafts(property?.options ?? []))
    const [visibility, setVisibility] = useState(source.settings.layout[property?.id ?? ''] ?? 'shown')
    const [conversion, setConversion] = useState<Conversion | null>(null)

    const t = useTranslations('memo')
    const { addProperty, changeProperty, changeType, tryType, changeVisibility, changeViewConfig, addOption, changeOption, removeOption } =
        useStructureCommands()

    const isTitle = type === 'title'
    const hasOtherType = property !== null && property.type !== type
    /** The hub makes the options of a changed property from what the rows have. */
    const hasDrafts = hasOptions({ type }) && !hasOtherType
    const canChangeType = property === null || !CONNECTED_TYPES.includes(property.type)
    const number = config.number ?? { unit: 'plain', shape: 'number' }
    const date = config.date ?? { day: 'full', time: 'twelve_hours' }

    const handleTypeChange = async (next: PropertyType) => {
        setType(next)
        setConversion(null)
        if (property === null) {
            const names = [t('database.statusGroup.todo'), t('database.statusGroup.in_progress'), t('database.statusGroup.complete')] as const
            setDrafts(next === 'status' ? createStatusDrafts(names) : [])
            return
        }
        if (next !== property.type) setConversion(await tryType(property.id, next))
    }

    const runStep = (propertyId: string, step: OptionStep) => {
        if (step.type === 'remove') return removeOption(step.id)
        return step.type === 'add' ? addOption(propertyId, step.option) : changeOption(step.id, step.changes)
    }

    const create = async () => {
        const propertyId = crypto.randomUUID()
        const changed = await addProperty(source.id, {
            id: propertyId,
            name: name.trim(),
            type,
            config,
            ...(hasOptions({ type }) ? { options: listNewOptions(drafts) } : {}),
        })
        if (changed === null) return false
        if ((view?.config.properties ?? []).length > 0 && view !== null) {
            const shown = arrangeProperties(source, view).map((column) => column.shown)
            changeViewConfig(view, { properties: [...shown, { propertyId, isVisible: true }] })
        }
        return visibility === 'shown' || (await changeVisibility(changed, propertyId, visibility)) !== null
    }

    const change = async (changed: MemoProperty) => {
        if (hasOtherType && (await changeType(changed.id, type)) === null) return false
        const newName = name.trim()
        if (newName !== changed.name || !isSameConfig(config, changed.config)) {
            const changes = { ...(newName === changed.name ? {} : { name: newName }), ...(isSameConfig(config, changed.config) ? {} : { config }) }
            if ((await changeProperty(changed.id, changes)) === null) return false
        }
        for (const step of hasDrafts ? listOptionSteps(changed.options, drafts) : []) {
            if ((await runStep(changed.id, step)) === null) return false
        }
        if (visibility === (source.settings.layout[changed.id] ?? 'shown')) return true
        return (await changeVisibility(source, changed.id, visibility)) !== null
    }

    return (
        <DialogForm
            submitLabel={t(property === null ? 'database.propertyAdd' : 'webhookSave')}
            cancelLabel={t('cancel')}
            canSubmit={name.trim() !== '' && drafts.every((draft) => draft.isNew || draft.name.trim() !== '')}
            isPending={isPending}
            onSubmit={() => onSubmit(property === null ? create() : change(property))}>
            <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                <FormField label={t('database.propertyName')} htmlFor={`${id}-name`}>
                    <Input
                        ref={nameRef}
                        id={`${id}-name`}
                        autoComplete='off'
                        value={name}
                        maxLength={NAME_MAX_LENGTH}
                        onChange={(event) => setName(event.target.value)}
                    />
                </FormField>
                {isTitle ? null : (
                    <FormField
                        label={t('database.propertyKind')}
                        htmlFor={`${id}-type`}
                        hint={
                            conversion !== null && conversion.valueCount > 0
                                ? t(conversion.lostCount > 0 ? 'database.typeLoses' : 'database.typeKeeps', conversion)
                                : undefined
                        }>
                        <OptionSelect
                            id={`${id}-type`}
                            aria-describedby={`${id}-type-hint`}
                            disabled={!canChangeType}
                            options={(canChangeType ? FREE_TYPES : [type]).map((value) => ({ value, label: t(`database.propertyType.${value}`) }))}
                            value={type}
                            onValueChange={(next) => void handleTypeChange(next)}
                        />
                    </FormField>
                )}
                {type === 'number' ? (
                    <div className='grid grid-cols-2 gap-3'>
                        <FormField label={t('database.numberUnit')} htmlFor={`${id}-unit`}>
                            <OptionSelect
                                id={`${id}-unit`}
                                options={NUMBER_UNITS.map((value) => ({ value, label: t(`database.unit.${value}`) }))}
                                value={number.unit}
                                onValueChange={(unit) => setConfig({ ...config, number: { ...number, unit } })}
                            />
                        </FormField>
                        <FormField label={t('database.numberDecimals')} htmlFor={`${id}-decimals`}>
                            <OptionSelect
                                id={`${id}-decimals`}
                                options={[
                                    { value: AUTO, label: t('database.numberDecimalsAuto') },
                                    ...DECIMALS.map((value) => ({ value, label: t('database.numberDecimalsCount', { count: Number(value) }) })),
                                ]}
                                value={number.decimals === null || number.decimals === undefined ? AUTO : String(number.decimals)}
                                onValueChange={(value) =>
                                    setConfig({ ...config, number: { ...number, decimals: value === AUTO ? undefined : Number(value) } })
                                }
                            />
                        </FormField>
                        <FormField label={t('database.numberShape')} htmlFor={`${id}-shape`}>
                            <OptionSelect
                                id={`${id}-shape`}
                                options={NUMBER_SHAPES.map((value) => ({ value, label: t(`database.shape.${value}`) }))}
                                value={number.shape}
                                onValueChange={(shape) => setConfig({ ...config, number: { ...number, shape } })}
                            />
                        </FormField>
                        {number.shape === 'number' ? null : (
                            <FormField label={t('database.numberFull')} htmlFor={`${id}-full`}>
                                <Input
                                    id={`${id}-full`}
                                    type='number'
                                    min={0}
                                    inputMode='decimal'
                                    value={number.full ?? FULL_BY_DEFAULT}
                                    onChange={(event) =>
                                        setConfig({ ...config, number: { ...number, full: Math.max(0, Number(event.target.value)) } })
                                    }
                                />
                            </FormField>
                        )}
                    </div>
                ) : null}
                {type === 'date' || type === 'created_time' || type === 'edited_time' ? (
                    <div className='grid grid-cols-2 gap-3'>
                        <FormField label={t('database.dateDay')} htmlFor={`${id}-day`}>
                            <OptionSelect
                                id={`${id}-day`}
                                options={DAY_FORMATS.map((value) => ({ value, label: t(`database.dayFormat.${value}`) }))}
                                value={date.day}
                                onValueChange={(day) => setConfig({ ...config, date: { ...date, day } })}
                            />
                        </FormField>
                        <FormField label={t('database.dateTime')} htmlFor={`${id}-time`}>
                            <OptionSelect
                                id={`${id}-time`}
                                options={TIME_FORMATS.map((value) => ({ value, label: t(`database.timeFormat.${value}`) }))}
                                value={date.time}
                                onValueChange={(time) => setConfig({ ...config, date: { ...date, time } })}
                            />
                        </FormField>
                    </div>
                ) : null}
                {type === 'unique_id' ? (
                    <FormField label={t('database.prefix')} htmlFor={`${id}-prefix`} hint={t('database.prefixHint')}>
                        <Input
                            id={`${id}-prefix`}
                            autoComplete='off'
                            value={config.prefix ?? ''}
                            maxLength={PREFIX_MAX_LENGTH}
                            aria-describedby={`${id}-prefix-hint`}
                            onChange={(event) => {
                                const prefix = event.target.value.replace(PREFIX_PATTERN, '')
                                setConfig({ ...config, prefix: prefix === '' ? undefined : prefix })
                            }}
                        />
                    </FormField>
                ) : null}
                {hasDrafts ? <OptionListForm drafts={drafts} hasGroups={type === 'status'} onChange={setDrafts} /> : null}
                {isTitle ? null : (
                    <FormField label={t('database.visibilityLabel')} htmlFor={`${id}-visibility`}>
                        <OptionSelect
                            id={`${id}-visibility`}
                            options={VISIBILITIES.map((value) => ({ value, label: t(`database.visibility.${value}`) }))}
                            value={visibility}
                            onValueChange={setVisibility}
                        />
                    </FormField>
                )}
            </div>
        </DialogForm>
    )
}

/** Adds a property to a source or changes one. Another type first says how many values it cannot keep. */
export const PropertyDialog: FC<PropertyDialogProps> = ({ onOpenChange, ...props }) => {
    const nameRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog
            slot='property-dialog'
            open
            title={t(props.property === null ? 'database.propertyAdd' : 'database.propertyEdit')}
            initialFocusRef={nameRef}
            shouldSelectText={props.property !== null}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <PropertyForm {...props} nameRef={nameRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}
