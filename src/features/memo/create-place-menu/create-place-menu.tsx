'use client'

import { FolderPlus, Plus, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type CreatePlaceMenuProps = { onFolderCreate: () => void; onDatabaseCreate: () => void }

/** The one button of the folders in the sidebar. Its menu names what can be made there. */
export const CreatePlaceMenu: FC<CreatePlaceMenuProps> = ({ onFolderCreate, onDatabaseCreate }) => {
    const t = useTranslations('memo')

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <BarIconButton label={t('nav.create')} line='none' className={cn('relative', COARSE_POINTER_TOUCH_TARGET)}>
                    <Plus aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' data-slot='create-place-menu' className='w-48'>
                <DropdownMenuItem onSelect={onFolderCreate}>
                    <FolderPlus aria-hidden='true' />
                    {t('createFolder')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onDatabaseCreate}>
                    <Table2 aria-hidden='true' />
                    {t('database.create')}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
