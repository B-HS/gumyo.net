'use client'

import { ChevronDown, ChevronUp, ExternalLink, Pencil, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { isWritten, readRelatedIds, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowButton } from '@features/memo/automation/row-button'
import { canFill, FillingMenu } from '@features/memo/database/filling-menu'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { RowChip } from '@features/memo/database/row-chip'
import { useMe } from '@features/memo/database/use-me'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useSeenRow } from '@features/memo/database/use-seen-source'
import { useValueText } from '@features/memo/database/use-value-text'
import { hasEditor, ValueEditor } from '@features/memo/database/value-editor'
import { ValueView } from '@features/memo/database/value-view'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePeople } from '@features/memo/people/people-context'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'

type RowPropertiesProps = {
    page: MemoPage
    source: MemoSource
    isEditable: boolean
    /** Nobody changes how the database is made. */
    isLocked: boolean
    onPropertyOpen: (property: MemoProperty | null) => void
}

const WEB_ADDRESS = /^https?:\/\//i

const toWebAddress = (text: string) => (WEB_ADDRESS.test(text) ? text : `https://${text}`)

/** What a row has in the properties of its source, above its text. Those that the source hides on pages come after a press. */
export const RowProperties: FC<RowPropertiesProps> = ({ page: stored, source: storedSource, isEditable, isLocked, onPropertyOpen }) => {
    const [editingId, setEditingId] = useState<string | null>(null)
    const [showsAll, setShowsAll] = useState(false)

    const t = useTranslations('memo')
    const me = useMe()
    const people = usePeople()
    const { changeCell } = useRowCommands()
    const { page, source } = useSeenRow(storedSource, stored)
    const { writePage } = useValueText()

    const properties = listProperties(source).filter(({ type }) => type !== 'title')
    const isShown = (property: MemoProperty) => {
        const visibility = source.settings.layout[property.id] ?? 'shown'
        return visibility === 'shown' || (visibility === 'hidden_when_empty' && readRowValue(page, property) !== null)
    }
    const shown = showsAll ? properties : properties.filter(isShown)
    const hiddenCount = properties.filter((property) => !isShown(property)).length

    const handlePress = (property: MemoProperty) => {
        const value = readRowValue(page, property)
        if (property.type === 'checkbox') changeCell(page, property, value === null ? { checkbox: true } : null)
        else if (property.type === 'person' && people.length === 0 && me !== null)
            changeCell(page, property, value === null ? { person: [me] } : null)
        else if (hasEditor(property)) setEditingId(property.id)
    }

    const renderRelated = (id: string) => (
        <MemoLink
            href={createDatabaseHref(id)}
            className='flex max-w-full min-w-0 outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
            <RowChip name={writePage(id)} className='max-w-full' />
        </MemoLink>
    )

    const renderValue = (property: MemoProperty) => {
        const value = readRowValue(page, property)
        const filling = page.isTemplate ? source.settings.templates?.[page.id]?.[property.id] : undefined
        const createView = () => {
            if (filling !== undefined) return <span>{t(`database.filling.${filling}`)}</span>
            return value === null && property.type !== 'checkbox' ? null : <ValueView property={property} value={value} isWrapped />
        }
        const view = createView()
        if (property.type === 'button')
            return (
                <div className='flex min-h-9 min-w-0 flex-1 items-center px-2.5 py-1.5'>
                    <RowButton page={page} property={property} isDisabled={!isEditable} />
                </div>
            )
        if (!isEditable || !isWritten(property))
            return (
                <div className='flex min-h-8 min-w-0 flex-1 items-center px-2.5 py-1.5 text-xs'>
                    {view ?? <span className='text-muted-foreground'>{t('database.empty')}</span>}
                </div>
            )
        const relatedIds = readRelatedIds(value)
        if (relatedIds.length > 0)
            return (
                <div className='flex min-h-8 min-w-0 flex-1 items-start gap-1 py-1.5 ps-2.5 pe-1'>
                    <ul className='flex min-w-0 flex-1 flex-wrap gap-1'>
                        {relatedIds.map((id) => (
                            <li key={id} className='flex max-w-full min-w-0'>
                                {renderRelated(id)}
                            </li>
                        ))}
                    </ul>
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('database.edit', { name: property.name })}
                        onClick={() => handlePress(property)}>
                        <Pencil aria-hidden='true' />
                    </Button>
                </div>
            )
        return (
            <button
                type='button'
                aria-label={t('database.edit', { name: property.name })}
                aria-pressed={property.type === 'checkbox' ? value !== null : undefined}
                onClick={() => handlePress(property)}
                className='flex min-h-8 min-w-0 flex-1 items-center px-2.5 py-1.5 text-start text-xs transition-colors outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:min-h-11'>
                {view ?? <span className='text-muted-foreground'>{t('database.empty')}</span>}
            </button>
        )
    }

    return (
        <section aria-label={t('database.properties')} data-slot='row-properties' className='flex flex-col border-y border-border'>
            <dl className='flex flex-col'>
                {shown.map((property) => {
                    const value = readRowValue(page, property)
                    return (
                        <div key={property.id} className='flex min-w-0 border-b border-border last:border-b-0'>
                            <dt className='flex w-32 shrink-0 border-e border-border md:w-40'>
                                <button
                                    type='button'
                                    disabled={isLocked}
                                    onClick={() => onPropertyOpen(property)}
                                    className={cn(
                                        'flex min-w-0 flex-1 items-center gap-2 px-1 text-start text-xs text-muted-foreground transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                        !isLocked && 'hover:text-foreground',
                                    )}>
                                    <PropertyIcon type={property.madeBy ?? property.type} />
                                    <span className='truncate leading-normal'>{property.name}</span>
                                </button>
                            </dt>
                            <dd className='relative flex min-w-0 flex-1 items-stretch'>
                                {renderValue(property)}
                                {value !== null && 'url' in value ? (
                                    <Button asChild variant='ghost' size='icon-sm' className='self-center'>
                                        <a
                                            href={toWebAddress(readText(value))}
                                            target='_blank'
                                            rel='noopener noreferrer'
                                            aria-label={t('database.openLink')}>
                                            <ExternalLink aria-hidden='true' />
                                        </a>
                                    </Button>
                                ) : null}
                                {page.isTemplate && isEditable && !isLocked && canFill(property) ? (
                                    <FillingMenu source={storedSource} templateId={page.id} property={property} />
                                ) : null}
                                {editingId === property.id ? (
                                    <ValueEditor
                                        property={property}
                                        value={value}
                                        initialText={null}
                                        isLocked={isLocked}
                                        rowId={page.id}
                                        onSave={(next) => changeCell(page, property, next)}
                                        onClose={() => setEditingId(null)}
                                    />
                                ) : null}
                            </dd>
                        </div>
                    )
                })}
            </dl>
            {hiddenCount > 0 || !isLocked ? (
                <div className='flex items-center gap-1 border-t border-border py-1 first:border-t-0'>
                    {isLocked ? null : (
                        <Button type='button' variant='ghost' size='xs' onClick={() => onPropertyOpen(null)} className='text-muted-foreground'>
                            <Plus aria-hidden='true' />
                            {t('database.propertyAdd')}
                        </Button>
                    )}
                    {hiddenCount > 0 ? (
                        <Button type='button' variant='ghost' size='xs' onClick={() => setShowsAll(!showsAll)} className='text-muted-foreground'>
                            {showsAll ? <ChevronUp aria-hidden='true' /> : <ChevronDown aria-hidden='true' />}
                            {showsAll ? t('database.propertiesFold') : t('database.propertiesHidden', { count: hiddenCount })}
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </section>
    )
}
