'use client'

import { ExternalLink, Link2, Lock, Radio } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { useFormCommands } from '@features/memo/form/use-form-commands'
import { createFormHref } from '@shared/memo/lib/public-address'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type FormMenuProps = { source: MemoSource; view: MemoView; isLocked: boolean }

/** Opens a form for answers, and gives away where they are written. */
export const FormMenu: FC<FormMenuProps> = ({ source, view, isLocked }) => {
    const t = useTranslations('memo.form')
    const { isOpen, toggleOpen, copyAddress } = useFormCommands(view, source)

    return (
        <>
            {isLocked ? null : (
                <BarButton label={t(isOpen ? 'close' : 'open')} icon={isOpen ? <Lock /> : <Radio />} isCollapsible onClick={toggleOpen} />
            )}
            <BarIconButton label={t('copy')} onClick={() => void copyAddress()}>
                <Link2 aria-hidden='true' />
            </BarIconButton>
            <BarIconButton label={t('visit')} href={createFormHref(view.id)} target='_blank'>
                <ExternalLink aria-hidden='true' />
            </BarIconButton>
        </>
    )
}
