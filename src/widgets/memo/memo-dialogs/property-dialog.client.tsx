'use client'

import { useQuery } from '@tanstack/react-query'
import { CirclePlay } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { automationsQueryOptions } from '@entities/memo/automation/automation.query'
import type { Automation } from '@entities/memo/automation/automation.schema'
import {
    type MemoProperty,
    type MemoPropertyConfig,
    type MemoSource,
    type MemoView,
    PROPERTY_TYPES,
    type PropertyType,
    VISIBILITIES,
} from '@entities/memo/database/database.schema'
import { arrangeProperties, type MemoSourceMap } from '@entities/memo/database/database-parts'
import { canHaveDefault, cleanDefault } from '@entities/memo/database/default-value'
import { nameProperties } from '@entities/memo/database/formula-text'
import { createOptionDrafts, listNewOptions, listOptionSteps, type OptionStep } from '@entities/memo/database/option-draft'
import { findOtherSide } from '@entities/memo/database/relation-change'
import { hasOptions } from '@entities/memo/database/row-value'
import { useAutomationCommands } from '@features/memo/automation/use-automation-commands'
import { OptionListForm } from '@features/memo/database/option-list-form'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { DateFormatFields } from '@features/memo/property-form/date-format-fields'
import { DefaultValueField } from '@features/memo/property-form/default-value-field'
import { FormulaField } from '@features/memo/property-form/formula-field'
import { NumberFormatFields } from '@features/memo/property-form/number-format-fields'
import { RelationFields } from '@features/memo/property-form/relation-fields'
import { RollupFields } from '@features/memo/property-form/rollup-fields'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type PropertyDialogProps = {
    source: MemoSource
    property: MemoProperty | null
    /** Shows a new property from the beginning. */
    view: MemoView | null
    onOpenChange: (isOpen: boolean) => void
    onDialogOpen: (dialog: MemoDialog) => void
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
/** What a property of these types has says nothing in another one. */
const CONNECTED_TYPES: readonly PropertyType[] = ['title', 'relation', 'rollup', 'formula', 'button']
const FREE_TYPES = PROPERTY_TYPES.filter((type) => !CONNECTED_TYPES.includes(type))
const NEW_TYPES = PROPERTY_TYPES.filter((type) => type !== 'title')

const createStatusDrafts = (names: readonly [string, string, string]) =>
    createOptionDrafts([
        { id: crypto.randomUUID(), name: names[0], color: 'gray', group: 'todo', position: 'a0' },
        { id: crypto.randomUUID(), name: names[1], color: 'blue', group: 'in_progress', position: 'a1' },
        { id: crypto.randomUUID(), name: names[2], color: 'green', group: 'complete', position: 'a2' },
    ]).map((draft) => ({ ...draft, isNew: true }))

/** Whether everything is there that the type cannot do without. */
const isConfigComplete = (type: PropertyType, { relation, rollup, formula }: MemoPropertyConfig) => {
    if (type === 'relation') return relation !== undefined
    if (type === 'rollup') return rollup !== undefined
    return type !== 'formula' || (formula?.expression ?? '').trim() !== ''
}

/** People write formulas with the names of the properties. */
const writeConfig = (config: MemoPropertyConfig, sources: MemoSourceMap): MemoPropertyConfig =>
    config.formula === undefined ? config : { ...config, formula: { expression: nameProperties(config.formula.expression, sources) } }

const isSameConfig = (left: MemoPropertyConfig, right: MemoPropertyConfig) => JSON.stringify(left) === JSON.stringify(right)

const PropertyForm: FC<PropertyFormProps> = ({ source, property, view, nameRef, isPending, onSubmit, onDialogOpen }) => {
    const id = useId()
    const [name, setName] = useState(property?.name ?? '')
    const [type, setType] = useState<PropertyType>(property?.type ?? 'text')
    const { pages, sources } = useMemoState()
    const otherSide = property?.type === 'relation' && property.mirrorOf === null ? findOtherSide(sources, property) : null
    const [firstConfig] = useState<MemoPropertyConfig>(() => writeConfig(property?.config ?? {}, sources))
    const [config, setConfig] = useState(firstConfig)
    const [mirrorName, setMirrorName] = useState(otherSide?.name ?? null)
    const [drafts, setDrafts] = useState(() => createOptionDrafts(property?.options ?? []))
    const [visibility, setVisibility] = useState(source.settings.layout[property?.id ?? ''] ?? 'shown')
    const [conversion, setConversion] = useState<Conversion | null>(null)

    const t = useTranslations('memo')
    const { addProperty, changeProperty, changeType, tryType, changeVisibility, changeViewConfig, addOption, changeOption, removeOption } =
        useStructureCommands()

    const { add: addAutomation } = useAutomationCommands()
    const { data: automations } = useQuery({ ...automationsQueryOptions(source.databaseId), enabled: property?.type === 'button' })
    const button = automations?.find((automation) => automation.id === property?.config.automationId)
    const database = pages.get(source.databaseId)

    const isTitle = type === 'title'
    const hasOtherType = property !== null && property.type !== type
    /** The hub makes the options of a changed property from what the rows have. */
    const hasDrafts = hasOptions({ type }) && !hasOtherType
    const canChangeType = property === null || !CONNECTED_TYPES.includes(property.type)
    const changedTypes = canChangeType ? FREE_TYPES : [type]
    const typeChoices = property === null ? NEW_TYPES : changedTypes
    const options = drafts.filter((draft) => draft.name.trim() !== '')
    const saidConfig = cleanDefault(config, type, options)

    const handleTypeChange = async (next: PropertyType) => {
        setType(next)
        setConversion(null)
        if (property !== null) setConfig(next === property.type ? firstConfig : {})
        if (property === null) {
            setConfig({})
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

    /** The button itself comes first, and what it does after the property is there. */
    const createButton = async () => {
        if (type !== 'button') return null
        return addAutomation({ pageId: null, sourceId: source.id, viewId: null, name: name.trim(), trigger: { type: 'button' }, actions: [] })
    }

    const openButton = (automation: Automation) => {
        if (database !== undefined) onDialogOpen({ type: 'automation', page: database, automation, sourceId: source.id, isFromList: false })
    }

    const create = async () => {
        const button = await createButton()
        if (type === 'button' && button === null) return false
        const propertyId = crypto.randomUUID()
        const changed = await addProperty(source.id, {
            id: propertyId,
            name: name.trim(),
            type,
            config: button === null ? saidConfig : { ...saidConfig, automationId: button.id },
            ...(hasOptions({ type }) ? { options: listNewOptions(drafts) } : {}),
            ...(type === 'relation' && mirrorName !== null ? { mirror: { name: mirrorName.trim() } } : {}),
        })
        if (changed === null) return false
        if ((view?.config.properties ?? []).length > 0 && view !== null) {
            const shown = arrangeProperties(source, view).map((column) => column.shown)
            changeViewConfig(view, { properties: [...shown, { propertyId, isVisible: true }] })
        }
        if (visibility !== 'shown' && (await changeVisibility(changed, propertyId, visibility)) === null) return false
        if (button === null) return true
        openButton(button)
        return false
    }

    const change = async (changed: MemoProperty) => {
        if (hasOtherType && (await changeType(changed.id, type)) === null) return false
        /** Before the default, which can be one of them. */
        for (const step of hasDrafts ? listOptionSteps(changed.options, drafts) : []) {
            if ((await runStep(changed.id, step)) === null) return false
        }
        const newName = name.trim()
        const isMirrorNew = (otherSide === null) !== (mirrorName === null)
        const changes = {
            ...(newName === changed.name ? {} : { name: newName }),
            ...(isSameConfig(saidConfig, firstConfig) ? {} : { config: saidConfig }),
            ...(isMirrorNew ? { mirror: mirrorName === null ? null : { name: mirrorName.trim() } } : {}),
        }
        if (Object.keys(changes).length > 0 && (await changeProperty(changed.id, changes)) === null) return false
        if (otherSide !== null && mirrorName !== null && mirrorName.trim() !== otherSide.name)
            if ((await changeProperty(otherSide.id, { name: mirrorName.trim() })) === null) return false
        if (visibility === (source.settings.layout[changed.id] ?? 'shown')) return true
        return (await changeVisibility(source, changed.id, visibility)) !== null
    }

    return (
        <DialogForm
            submitLabel={t(property === null ? 'database.propertyAdd' : 'webhookSave')}
            cancelLabel={t('cancel')}
            canSubmit={
                name.trim() !== '' &&
                mirrorName?.trim() !== '' &&
                isConfigComplete(type, config) &&
                drafts.every((draft) => draft.isNew || draft.name.trim() !== '')
            }
            isPending={isPending}
            onSubmit={() => onSubmit(property === null ? create() : change(property))}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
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
                            options={typeChoices.map((value) => ({ value, label: t(`database.propertyType.${value}`) }))}
                            value={type}
                            onValueChange={(next) => void handleTypeChange(next)}
                        />
                    </FormField>
                )}
                {type === 'relation' ? (
                    <RelationFields
                        source={source}
                        property={property}
                        config={config}
                        mirrorName={mirrorName}
                        onChange={setConfig}
                        onMirrorNameChange={setMirrorName}
                    />
                ) : null}
                {type === 'rollup' ? <RollupFields source={source} property={property} config={config} onChange={setConfig} /> : null}
                {type === 'formula' ? (
                    <FormulaField
                        source={source}
                        propertyId={property?.id ?? null}
                        expression={config.formula?.expression ?? ''}
                        onChange={(expression) => setConfig({ ...config, formula: { expression } })}
                    />
                ) : null}
                {button === undefined ? null : (
                    <Button type='button' variant='outline' size='sm' onClick={() => openButton(button)} className='self-start'>
                        <CirclePlay aria-hidden='true' />
                        {t('automation.buttonEdit')}
                    </Button>
                )}
                {type === 'number' ? <NumberFormatFields config={config} onChange={setConfig} /> : null}
                {type === 'date' || type === 'created_time' || type === 'edited_time' ? (
                    <DateFormatFields config={config} onChange={setConfig} />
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
                {canHaveDefault(type) && !hasOtherType ? (
                    <DefaultValueField property={{ type, options, config: saidConfig }} onChange={setConfig} />
                ) : null}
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
            </ScrollFrame>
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
