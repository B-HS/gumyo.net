'use client'

import { CalendarClock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import type { MemoProperty, MemoSource, PropertyType, TemplateFilling } from '@entities/memo/database/database.schema'
import { useTemplateCommands } from '@features/memo/database/use-template-commands'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

type FillingMenuProps = { source: MemoSource; templateId: string; property: MemoProperty }

const NOTHING = 'nothing'
const FILLINGS: Partial<Record<PropertyType, readonly TemplateFilling[]>> = { date: ['today', 'now'], person: ['me'] }

export const canFill = ({ type }: Pick<MemoProperty, 'type'>) => type in FILLINGS

/** Lets a template leave a property open until somebody makes a row of it. */
export const FillingMenu: FC<FillingMenuProps> = ({ source, templateId, property }) => {
    const t = useTranslations('memo')
    const { setFilling } = useTemplateCommands()

    const fillings = FILLINGS[property.type] ?? []
    const chosen = source.settings.templates?.[templateId]?.[property.id]

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('database.fillingOf', { name: property.name })}
                    className='self-center'>
                    <CalendarClock aria-hidden='true' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <RadioMenuGroup
                    aria-label={t('database.fillingOf', { name: property.name })}
                    value={chosen ?? NOTHING}
                    options={[
                        { value: NOTHING, label: t('database.fillingNone') },
                        ...fillings.map((filling) => ({ value: filling, label: t(`database.filling.${filling}`) })),
                    ]}
                    onChange={(value) => void setFilling(source, templateId, property.id, fillings.find((filling) => filling === value) ?? null)}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
