'use client'

import { CopyPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { type FC, type PropsWithChildren, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@sharpening/core/lib/cn'
import { publicationApi } from '@entities/memo/publication/publication.api'
import type { PublicTheme } from '@entities/memo/publication/publication.schema'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { createLoginHref } from '@shared/lib/login-path'
import { LOGIN_PATH } from '@shared/memo/constants/site'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { createPublicHref } from '@shared/memo/lib/public-address'
import { BarButton } from '@shared/ui/bar-button'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

type PublicMemoFrameProps = PropsWithChildren<{ slug: string; name: string; theme: PublicTheme; allowsDuplicate: boolean }>

/** What stands around a published memo. Its owner may have chosen the theme. */
export const PublicMemoFrame: FC<PublicMemoFrameProps> = ({ slug, name, theme, allowsDuplicate, children }) => {
    const [copyId] = useState(() => crypto.randomUUID())
    const [isCopying, setIsCopying] = useState(false)

    const t = useTranslations()
    const locale = useLocale()
    const setLocale = useSetLocale()

    const isThemeChosen = theme !== 'auto'

    const handleDuplicate = async () => {
        setIsCopying(true)
        try {
            const { page } = await publicationApi.duplicate(slug, copyId)
            window.location.assign(createPageHref(page.id, { type: 'all' }))
        } catch (error) {
            setIsCopying(false)
            if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED)
                window.location.assign(createLoginHref(createPublicHref(slug), { loginPath: LOGIN_PATH }))
            else toast.error(t('memo.publicCopyFailed'))
        }
    }

    return (
        <div
            data-slot='public-memo'
            {...(isThemeChosen ? { 'data-theme': theme, 'data-palette': 'neutral' } : {})}
            className={cn('memo-public flex min-h-dvh flex-col bg-background text-foreground', isThemeChosen && theme)}>
            <SiteHeader
                brand={
                    <Link
                        href={createPublicHref(slug)}
                        className='flex h-full max-w-80 min-w-0 items-center border-e border-border px-3.5 text-xs font-semibold tracking-tight outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <span className='truncate leading-normal'>{name}</span>
                    </Link>
                }
                end={
                    <>
                        {allowsDuplicate ? (
                            <BarButton
                                label={t('memo.publicCopy')}
                                icon={<CopyPlus />}
                                isBusy={isCopying}
                                onClick={() => void handleDuplicate()}
                                className='border-s border-border'
                            />
                        ) : null}
                        {isThemeChosen ? null : (
                            <ThemeButton
                                isWide
                                labels={{
                                    system: t('ui.themeSystem'),
                                    light: t('ui.themeLight'),
                                    dark: t('ui.themeDark'),
                                    action: t.raw('ui.themeAction'),
                                }}
                            />
                        )}
                        <LocaleDropdown isWide value={locale} label={t.raw('memo.languageLabel')} menuLabel={t('ui.language')} onChange={setLocale} />
                    </>
                }
            />
            <main className='flex flex-1 flex-col'>{children}</main>
        </div>
    )
}
