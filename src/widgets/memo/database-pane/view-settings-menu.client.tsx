'use client'

import { ChartColumn, LayoutPanelTop, Palette, Settings2, Workflow } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import {
    CARD_SIZES,
    type MemoCard,
    type MemoGrouping,
    type MemoProperty,
    type MemoSource,
    type MemoView,
    SOURCE_VIEW_TYPES,
} from '@entities/memo/database/database.schema'
import { type DateSource, getTimelineScale, listDateProperties, TIMELINE_SCALE_NAMES } from '@entities/memo/database/row-bars'
import { canGroup, listGroupWays } from '@entities/memo/database/row-group'
import { getChart } from '@entities/memo/database/chart'
import { needsGroups, type ViewGrouping } from '@entities/memo/database/view-rows'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { ViewIcon } from '@features/memo/database-view/view-icon'
import { BarButton } from '@shared/ui/bar-button'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'
import { ChartFields } from '@widgets/memo/database-pane/chart-fields'
import { MapFields } from '@widgets/memo/database-pane/map-fields'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewSettingsMenuProps = {
    source: MemoSource
    view: MemoView
    properties: readonly MemoProperty[]
    grouping: ViewGrouping | null
    subgrouping: ViewGrouping | null
    dates: DateSource | null
    onDialogOpen: (dialog: MemoDialog) => void
}

type SettingsFormProps = Omit<ViewSettingsMenuProps, 'onDialogOpen'> & {
    onColorsOpen: () => void
    onPageOpen: () => void
    onLinksOpen: () => void
    onChartOpen: () => void
}

const DEFAULT_CARD: MemoCard = { picture: 'none', size: 'medium', isFitted: false, hasColoredColumns: false }
const NOTHING = ''
const COVER = 'cover'
const CONTENT = 'content'
const PICTURE_VALUES = { none: NOTHING, cover: COVER, content: CONTENT } as const satisfies Record<Exclude<MemoCard['picture'], 'property'>, string>
const DATE_WAYS_START = 'value'

type GroupFieldsProps = Pick<SettingsFormProps, 'view' | 'properties' | 'grouping'> & {
    /** What the groups inside of the groups are called, if these are them. */
    insideLabel?: string
}

const GroupFields: FC<GroupFieldsProps> = ({ view, properties, grouping, insideLabel }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { changeViewConfig } = useStructureCommands()

    const isInside = insideLabel !== undefined
    const save = (group: MemoGrouping | undefined) => changeViewConfig(view, isInside ? { subgroup: group } : { group })
    const ways = grouping === null ? [] : listGroupWays(grouping.property)
    const isDate = ways.includes('month')
    const none = !isInside && needsGroups(view) ? [] : [{ value: NOTHING, label: t('database.groupNone') }]

    return (
        <>
            <FormField label={insideLabel ?? t('database.group')} htmlFor={`${id}-group`}>
                <OptionSelect
                    id={`${id}-group`}
                    options={[...none, ...properties.filter(canGroup).map((property) => ({ value: property.id, label: property.name }))]}
                    value={grouping?.property.id ?? NOTHING}
                    onValueChange={(propertyId) => save(propertyId === NOTHING ? undefined : { propertyId, by: 'value', direction: 'asc' })}
                />
            </FormField>
            {grouping !== null && ways.length > 1 ? (
                <FormField label={t('database.groupWayLabel')} htmlFor={`${id}-way`}>
                    <OptionSelect
                        id={`${id}-way`}
                        options={ways.map((way) => ({
                            value: way,
                            label: t(`database.groupWay.${isDate && way === DATE_WAYS_START ? 'day' : way}`),
                        }))}
                        value={grouping.grouping.by}
                        onValueChange={(by) => save({ ...grouping.grouping, by })}
                    />
                </FormField>
            ) : null}
            {grouping?.property.type === 'number' ? (
                <FormField label={t('database.groupSize')} htmlFor={`${id}-size`}>
                    <Input
                        id={`${id}-size`}
                        type='number'
                        min={0}
                        step='any'
                        defaultValue={grouping.grouping.size}
                        onBlur={({ target: { valueAsNumber } }) =>
                            save({ ...grouping.grouping, size: valueAsNumber > 0 ? valueAsNumber : undefined })
                        }
                        className='font-mono tabular-nums'
                    />
                </FormField>
            ) : null}
            {grouping === null || (isInside && view.type !== 'board') ? null : (
                <>
                    <SwitchField
                        id={`${id}-reversed`}
                        label={t('database.groupIsReversed')}
                        checked={grouping.grouping.direction === 'desc'}
                        onCheckedChange={(isOn) => save({ ...grouping.grouping, direction: isOn ? 'desc' : 'asc' })}
                    />
                    <SwitchField
                        id={`${id}-empty`}
                        label={t('database.groupHidesEmpty')}
                        checked={grouping.grouping.hidesEmpty === true}
                        onCheckedChange={(hidesEmpty) => save({ ...grouping.grouping, hidesEmpty })}
                    />
                </>
            )}
        </>
    )
}

const CardFields: FC<Pick<SettingsFormProps, 'view' | 'properties'>> = ({ view, properties }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { changeViewConfig } = useStructureCommands()

    const card = view.config.card ?? DEFAULT_CARD
    const save = (changes: Partial<MemoCard>) => changeViewConfig(view, { card: { ...card, ...changes } })
    const pictures = properties.filter(({ type }) => type === 'files')

    const savePicture = (value: string) => {
        if (value === NOTHING) save({ picture: 'none', propertyId: undefined })
        else if (value === COVER || value === CONTENT) save({ picture: value, propertyId: undefined })
        else save({ picture: 'property', propertyId: value })
    }

    return (
        <>
            <FormField label={t('database.cardSize')} htmlFor={`${id}-size`}>
                <OptionSelect
                    id={`${id}-size`}
                    options={CARD_SIZES.map((size) => ({ value: size, label: t(`database.cardSizeOption.${size}`) }))}
                    value={card.size}
                    onValueChange={(size) => save({ size })}
                />
            </FormField>
            <FormField label={t('database.cardPicture')} htmlFor={`${id}-picture`}>
                <OptionSelect
                    id={`${id}-picture`}
                    options={[
                        { value: NOTHING, label: t('database.cardPictureNone') },
                        { value: COVER, label: t('database.cardPictureCover') },
                        { value: CONTENT, label: t('database.cardPictureContent') },
                        ...pictures.map((property) => ({ value: property.id, label: property.name })),
                    ]}
                    value={card.picture === 'property' ? (card.propertyId ?? NOTHING) : PICTURE_VALUES[card.picture]}
                    onValueChange={savePicture}
                />
            </FormField>
            {card.picture !== 'none' ? (
                <SwitchField
                    id={`${id}-fitted`}
                    label={t('database.cardFitted')}
                    checked={card.isFitted}
                    onCheckedChange={(isFitted) => save({ isFitted })}
                />
            ) : null}
            {view.type === 'board' ? (
                <SwitchField
                    id={`${id}-colored`}
                    label={t('database.cardColored')}
                    checked={card.hasColoredColumns}
                    onCheckedChange={(hasColoredColumns) => save({ hasColoredColumns })}
                />
            ) : null}
        </>
    )
}

const DateFields: FC<Pick<SettingsFormProps, 'view' | 'properties'> & { dates: DateSource | null }> = ({ view, properties, dates }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { changeViewConfig } = useStructureCommands()

    if (dates === null) return null
    const choices = listDateProperties(properties).map((property) => ({ value: property.id, label: property.name }))

    return (
        <>
            <FormField label={t('database.dateProperty')} htmlFor={`${id}-start`}>
                <OptionSelect
                    id={`${id}-start`}
                    options={choices}
                    value={dates.start.id}
                    onValueChange={(datePropertyId) => changeViewConfig(view, { datePropertyId })}
                />
            </FormField>
            {choices.length > 1 ? (
                <FormField label={t('database.endProperty')} htmlFor={`${id}-end`}>
                    <OptionSelect
                        id={`${id}-end`}
                        options={[
                            { value: NOTHING, label: t('database.endPropertyNone') },
                            ...choices.filter(({ value }) => value !== dates.start.id),
                        ]}
                        value={dates.end?.id ?? NOTHING}
                        onValueChange={(endPropertyId) =>
                            changeViewConfig(view, { endPropertyId: endPropertyId === NOTHING ? undefined : endPropertyId })
                        }
                    />
                </FormField>
            ) : null}
            {view.type === 'timeline' ? (
                <>
                    <FormField label={t('database.scale')} htmlFor={`${id}-scale`}>
                        <OptionSelect
                            id={`${id}-scale`}
                            options={TIMELINE_SCALE_NAMES.map((scale) => ({ value: scale, label: t(`database.scaleOption.${scale}`) }))}
                            value={getTimelineScale(view.config.scale)}
                            onValueChange={(scale) => changeViewConfig(view, { scale })}
                        />
                    </FormField>
                    <SwitchField
                        id={`${id}-titles`}
                        label={t('database.hasTitles')}
                        checked={view.config.hasTable !== false}
                        onCheckedChange={(hasTable) => changeViewConfig(view, { hasTable })}
                    />
                </>
            ) : null}
        </>
    )
}

const SettingsForm: FC<SettingsFormProps> = ({
    source,
    view,
    properties,
    grouping,
    subgrouping,
    dates,
    onColorsOpen,
    onPageOpen,
    onLinksOpen,
    onChartOpen,
}) => {
    const t = useTranslations('memo')
    const { changeView } = useStructureCommands()

    const isForm = view.type === 'form'
    /** A form stands on its own, and not between the rows of a text or a dashboard. */
    const types = SOURCE_VIEW_TYPES.filter((type) => type !== 'form' || isForm || view.blockId === null)
    const chartType = view.type === 'chart' ? getChart(view).type : null
    const canSplit = chartType !== null && chartType !== 'number' && chartType !== 'donut'

    return (
        <>
            <div className='flex flex-col gap-4 border-b border-border p-3'>
                <SegmentedControl
                    aria-label={t('database.layout')}
                    columns={3}
                    options={types.map((type) => ({
                        value: type,
                        ariaLabel: t(`database.viewType.${type}`),
                        label: (
                            <span className='flex flex-col items-center gap-1'>
                                <ViewIcon type={type} className='size-4' />
                                <span className='text-2xs leading-normal'>{t(`database.viewType.${type}`)}</span>
                            </span>
                        ),
                    }))}
                    value={types.find((type) => type === view.type) ?? 'table'}
                    onChange={(type) => changeView(view, { type })}
                    className='h-auto'
                    itemClassName='h-14'
                />
                {view.type === 'board' || view.type === 'gallery' ? <CardFields view={view} properties={properties} /> : null}
                {view.type === 'calendar' || view.type === 'timeline' ? <DateFields view={view} properties={properties} dates={dates} /> : null}
                {chartType === null ? null : <ChartFields view={view} properties={properties} isSplit={canSplit && subgrouping !== null} />}
                {view.type === 'map' ? <MapFields source={source} view={view} /> : null}
                {isForm || view.type === 'map' || view.type === 'calendar' || chartType === 'number' ? null : (
                    <GroupFields view={view} properties={properties} grouping={grouping} />
                )}
                {canSplit ? <GroupFields view={view} properties={properties} grouping={subgrouping} insideLabel={t('chart.split')} /> : null}
                {view.type === 'board' ? (
                    <GroupFields
                        view={view}
                        properties={properties.filter(({ id }) => id !== grouping?.property.id)}
                        grouping={subgrouping}
                        insideLabel={t('database.lanes')}
                    />
                ) : null}
            </div>
            {chartType === null ? null : (
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    onClick={onChartOpen}
                    className='h-9 w-full shrink-0 justify-start border-b border-border px-3'>
                    <ChartColumn aria-hidden='true' />
                    {t('chart.style')}
                </Button>
            )}
            {isForm ? null : (
                <Button
                    type='button'
                    variant='ghost'
                    size='bar-sm'
                    onClick={onColorsOpen}
                    className='h-9 w-full shrink-0 justify-start border-b border-border px-3'>
                    <Palette aria-hidden='true' />
                    {t('database.colorsCount', { count: view.config.colors?.length ?? 0 })}
                </Button>
            )}
            <Button
                type='button'
                variant='ghost'
                size='bar-sm'
                onClick={onPageOpen}
                className='h-9 w-full shrink-0 justify-start border-b border-border px-3'>
                <LayoutPanelTop aria-hidden='true' />
                {t('database.pageLayoutTitle')}
            </Button>
            <Button type='button' variant='ghost' size='bar-sm' onClick={onLinksOpen} className='h-9 w-full shrink-0 justify-start px-3'>
                <Workflow aria-hidden='true' />
                {t('database.rowLinks')}
            </Button>
        </>
    )
}

/** How a view looks: as a table, a board, a list or a gallery, and what goes together in it. */
export const ViewSettingsMenu: FC<ViewSettingsMenuProps> = ({ source, onDialogOpen, ...props }) => {
    const [isOpen, setIsOpen] = useState(false)
    const t = useTranslations('memo')

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton
                        label={t('database.layout')}
                        icon={<Settings2 />}
                        isCollapsible
                        aria-expanded={isOpen}
                        onClick={() => setIsOpen(!isOpen)}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={t('database.viewSettings')}
                className='flex max-h-(--radix-popover-content-available-height) w-72 flex-col'>
                <ScrollFrame contentClassName='flex flex-col'>
                    <SettingsForm
                        key={props.view.id}
                        {...props}
                        source={source}
                        onColorsOpen={() => {
                            setIsOpen(false)
                            onDialogOpen({ type: 'view-colors', view: props.view, properties: props.properties })
                        }}
                        onChartOpen={() => {
                            setIsOpen(false)
                            onDialogOpen({ type: 'chart-style', view: props.view })
                        }}
                        onPageOpen={() => {
                            setIsOpen(false)
                            onDialogOpen({ type: 'page-layout', source })
                        }}
                        onLinksOpen={() => {
                            setIsOpen(false)
                            onDialogOpen({ type: 'row-links', source })
                        }}
                    />
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
