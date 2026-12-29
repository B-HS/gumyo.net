'use client'

import { ChevronDown, FileStack, Pencil, Plus, SquareDashed } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useTemplateName } from '@features/memo/database/use-template-name'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type NewRowButtonProps = {
    templates: readonly MemoPage[]
    /** What the button itself begins with. */
    defaultTemplate: MemoPage | undefined
    isBusy: boolean
    /** `null` is for an empty row. */
    onCreate: (template: MemoPage | null) => void
    onManage: () => void
}

/** Adds a row, empty or as a template has it. */
export const NewRowButton: FC<NewRowButtonProps> = ({ templates, defaultTemplate, isBusy, onCreate, onManage }) => {
    const t = useTranslations('memo')
    const getTemplateName = useTemplateName()

    return (
        <>
            <ActionMenu
                trigger={
                    <BarIconButton isWide label={t('database.templates')} tooltipSide='top'>
                        <ChevronDown aria-hidden='true' />
                    </BarIconButton>
                }
                side='top'
                items={[
                    ...templates.map((template) => ({
                        key: template.id,
                        label: getTemplateName(template),
                        icon: <FileStack />,
                        onSelect: () => onCreate(template),
                    })),
                    { key: 'empty', label: t('database.templateNone'), icon: <SquareDashed />, onSelect: () => onCreate(null) },
                    { key: 'manage', label: t('database.templatesManage'), icon: <Pencil />, onSelect: onManage },
                ]}
            />
            <BarButton
                tone='primary'
                line='none'
                label={t('database.addRow')}
                icon={<Plus />}
                isBusy={isBusy}
                className='max-md:min-w-28'
                onClick={() => onCreate(defaultTemplate ?? null)}
            />
        </>
    )
}
