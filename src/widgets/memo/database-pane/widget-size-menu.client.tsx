'use client'

import { Scaling } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import type { DashboardRow } from '@entities/memo/database/dashboard'
import { VIEW_HEIGHTS } from '@entities/memo/database/database.schema'
import { BarButton } from '@shared/ui/bar-button'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type WidgetSizeMenuProps = {
    width: number
    height: DashboardRow['height']
    onWidthChange: (width: number) => void
    onHeightChange: (height: DashboardRow['height']) => void
}

const WIDTHS = ['3', '4', '5', '6', '7', '8', '9', '12'] as const

/** How wide a view of a dashboard is, and how high its row. */
export const WidgetSizeMenu: FC<WidgetSizeMenuProps> = ({ width, height, onWidthChange, onHeightChange }) => {
    const [isOpen, setIsOpen] = useState(false)
    const id = useId()
    const t = useTranslations('memo')

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton
                        label={t('dashboard.size')}
                        icon={<Scaling />}
                        isCollapsible
                        aria-expanded={isOpen}
                        onClick={() => setIsOpen(!isOpen)}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent align='end' aria-label={t('dashboard.size')} className='flex w-60 flex-col gap-4 p-3'>
                <FormField label={t('dashboard.width')} htmlFor={`${id}-width`} hint={t('dashboard.widthHint')}>
                    <OptionSelect
                        id={`${id}-width`}
                        aria-describedby={`${id}-width-hint`}
                        options={WIDTHS.map((option) => ({ value: option, label: t(`dashboard.widthOption.${option}`) }))}
                        value={WIDTHS.find((option) => option === `${width}`) ?? ''}
                        placeholder={t('dashboard.widthOther', { width })}
                        onValueChange={(next) => onWidthChange(Number(next))}
                    />
                </FormField>
                <FormField label={t('dashboard.height')} htmlFor={`${id}-height`}>
                    <OptionSelect
                        id={`${id}-height`}
                        options={VIEW_HEIGHTS.map((option) => ({ value: option, label: t(`database.cardSizeOption.${option}`) }))}
                        value={height}
                        onValueChange={onHeightChange}
                    />
                </FormField>
            </PopoverContent>
        </Popover>
    )
}
