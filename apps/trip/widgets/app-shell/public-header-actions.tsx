'use client'

import { ChevronDownIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import type { FC } from 'react'
import { isNavItemActive, type NavActiveTarget } from '@/features/app-shell/nav-active'
import { DEFAULT_BOARDS } from '@/shared/constant/community'
import { BOARDS_PATH, EXPLORE_PATH, HOME_PATH, LOGIN_PATH, SIGNUP_PATH } from '@/shared/constant/route'
import { useSession } from '@/shared/lib/auth-client'
import { CellButton } from '@/shared/ui/cell-button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { LocaleSwitcher } from '@/widgets/app-shell/locale-switcher'
import { ThemeToggle } from '@/shared/ui/theme-toggle'

const BOARD_MENU_CONTENT_CLASS = 'min-w-36'
const BOARD_MENU_ITEM_CLASS = 'aria-[current=page]:bg-muted aria-[current=page]:font-medium'

type BoardMenuHref = typeof BOARDS_PATH | `${typeof BOARDS_PATH}/${(typeof DEFAULT_BOARDS)[number]['key']}`

type BoardMenuItem = NavActiveTarget<BoardMenuHref> & { label: string }

export const PublicHeaderActions: FC = () => {
    const t = useTranslations('common')
    const tBoards = useTranslations('community.boards')
    const pathname = usePathname()
    const { data: session, isPending } = useSession()

    const boardMenuItems: BoardMenuItem[] = [
        { href: BOARDS_PATH, label: t('nav.boardsAll') },
        ...DEFAULT_BOARDS.map((board) => ({ href: `${BOARDS_PATH}/${board.key}` as const, label: tBoards(`${board.key}.name`), matchPrefix: true })),
    ]

    return (
        <>
            <div className='flex items-center bg-background sm:px-1'>
                <ThemeToggle />
            </div>
            <LocaleSwitcher />
            <div className='flex items-stretch gap-px bg-seam'>
                <CellButton className='max-sm:hidden' asChild>
                    <Link href={EXPLORE_PATH}>{t('nav.explore')}</Link>
                </CellButton>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <CellButton>
                            {t('nav.boards')}
                            <ChevronDownIcon className='max-sm:hidden!' aria-hidden />
                        </CellButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className={BOARD_MENU_CONTENT_CLASS}>
                        <DropdownMenuItem className='sm:hidden' asChild>
                            <Link href={EXPLORE_PATH}>{t('nav.explore')}</Link>
                        </DropdownMenuItem>
                        {boardMenuItems.map((item) => (
                            <DropdownMenuItem className={BOARD_MENU_ITEM_CLASS} key={item.href} asChild>
                                <Link href={item.href} aria-current={isNavItemActive(pathname, item) ? 'page' : undefined}>
                                    {item.label}
                                </Link>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
                {!isPending &&
                    (session ? (
                        <CellButton asChild>
                            <Link href={HOME_PATH}>{t('actions.home')}</Link>
                        </CellButton>
                    ) : (
                        <>
                            <CellButton asChild>
                                <Link href={LOGIN_PATH}>{t('actions.login')}</Link>
                            </CellButton>
                            <CellButton tone='primary' asChild>
                                <Link href={SIGNUP_PATH}>{t('actions.start')}</Link>
                            </CellButton>
                        </>
                    ))}
            </div>
        </>
    )
}
