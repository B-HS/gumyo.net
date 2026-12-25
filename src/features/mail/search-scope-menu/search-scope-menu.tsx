'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'

export type SearchScopeMenuProps = {
    isAllAccounts: boolean
    isJunkIncluded: boolean
    onAllAccountsChange: (checked: boolean) => void
    onIncludeJunkChange: (checked: boolean) => void
}

/** Widens a search to every account or to trash and spam. The menu stays open so that both can be changed. */
export const SearchScopeMenu: FC<SearchScopeMenuProps> = ({ isAllAccounts, isJunkIncluded, onAllAccountsChange, onIncludeJunkChange }) => {
    const t = useTranslations('mail.search')
    const activeCount = Number(isAllAccounts) + Number(isJunkIncluded)

    const keepMenuOpen = (event: Event) => event.preventDefault()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='bar-sm' aria-label={t('scopeLabel', { count: activeCount })} className='border-s border-border'>
                    {t('scope')}
                    {activeCount > 0 && <Badge variant='outline'>{activeCount}</Badge>}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-52'>
                <DropdownMenuCheckboxItem checked={isAllAccounts} onCheckedChange={onAllAccountsChange} onSelect={keepMenuOpen}>
                    {t('allAccounts')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem checked={isJunkIncluded} onCheckedChange={onIncludeJunkChange} onSelect={keepMenuOpen}>
                    {t('includeTrashSpam')}
                </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
