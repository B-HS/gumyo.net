'use client'

import { ExternalLink, Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { isWritten, readRelatedIds, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowButton } from '@features/memo/automation/row-button'
import { canFill, FillingMenu } from '@features/memo/database/filling-menu'
import { RelatedRows } from '@features/memo/database/related-rows'
import { useMe } from '@features/memo/database/use-me'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { hasEditor, ValueEditor } from '@features/memo/database/value-editor'
import { ValueView } from '@features/memo/database/value-view'
import { usePeople } from '@features/memo/people/people-context'

type RowPropertyValueProps = {
    /** The row with what rollups and formulas come to. */
    page: MemoPage
    property: MemoProperty
    /** As the hub has them. */
    stored: { page: MemoPage; source: MemoSource }
    isEditable: boolean
    /** Nobody changes how the database is made. */
    isLocked: boolean
}

const WEB_ADDRESS = /^https?:\/\//i

const toWebAddress = (text: string) => (WEB_ADDRESS.test(text) ? text : `https://${text}`)

/** What an open row has in one property, with a way to change it in place. */
export const RowPropertyValue: FC<RowPropertyValueProps> = ({ page, property, stored, isEditable, isLocked }) => {
    const [isEditing, setIsEditing] = useState(false)

    const t = useTranslations('memo')
    const me = useMe()
    const people = usePeople()
    const { changeCell } = useRowCommands()

    const value = readRowValue(page, property)
    const relatedIds = readRelatedIds(value)
    const isFixed = !isEditable || !isWritten(property)
    const filling = page.isTemplate ? stored.source.settings.templates?.[page.id]?.[property.id] : undefined

    const handlePress = () => {
        if (property.type === 'checkbox') changeCell(page, property, value === null ? { checkbox: true } : null)
        else if (property.type === 'person' && people.length === 0 && me !== null)
            changeCell(page, property, value === null ? { person: [me] } : null)
        else if (hasEditor(property)) setIsEditing(true)
    }

    const createView = () => {
        if (filling !== undefined) return <span>{t(`database.filling.${filling}`)}</span>
        if (value === null && property.type !== 'checkbox') return <span className='text-muted-foreground'>{t('database.empty')}</span>
        return <ValueView property={property} value={value} isWrapped />
    }

    const createValue = () => {
        if (property.type === 'button')
            return (
                <div className='flex min-h-9 min-w-0 flex-1 items-center px-2.5 py-1.5'>
                    <RowButton page={page} property={property} isDisabled={!isEditable} />
                </div>
            )
        if (relatedIds.length > 0)
            return (
                <div className='flex min-h-8 min-w-0 flex-1 items-start gap-1 py-1.5 ps-2.5 pe-1'>
                    <RelatedRows page={stored.page} propertyId={property.id} ids={relatedIds} />
                    {isFixed ? null : (
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            aria-label={t('database.edit', { name: property.name })}
                            onClick={handlePress}>
                            <Pencil aria-hidden='true' />
                        </Button>
                    )}
                </div>
            )
        if (isFixed) return <div className='flex min-h-8 min-w-0 flex-1 items-center px-2.5 py-1.5 text-xs'>{createView()}</div>
        return (
            <button
                type='button'
                aria-label={t('database.edit', { name: property.name })}
                aria-pressed={property.type === 'checkbox' ? value !== null : undefined}
                onClick={handlePress}
                className='flex min-h-8 min-w-0 flex-1 items-center px-2.5 py-1.5 text-start text-xs transition-colors outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:min-h-11'>
                {createView()}
            </button>
        )
    }

    return (
        <>
            {createValue()}
            {value !== null && 'url' in value ? (
                <Button asChild variant='ghost' size='icon-sm' className='self-center'>
                    <a href={toWebAddress(readText(value))} target='_blank' rel='noopener noreferrer' aria-label={t('database.openLink')}>
                        <ExternalLink aria-hidden='true' />
                    </a>
                </Button>
            ) : null}
            {page.isTemplate && isEditable && !isLocked && canFill(property) ? (
                <FillingMenu source={stored.source} templateId={page.id} property={property} />
            ) : null}
            {isEditing ? (
                <ValueEditor
                    property={property}
                    value={value}
                    initialText={null}
                    isLocked={isLocked}
                    rowId={page.id}
                    onSave={(next) => changeCell(page, property, next)}
                    onClose={() => setIsEditing(false)}
                />
            ) : null}
        </>
    )
}
