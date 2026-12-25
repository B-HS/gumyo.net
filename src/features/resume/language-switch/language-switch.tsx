import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ButtonGroup } from '@sharpening/core/components/button-group'
import { cn } from '@sharpening/core/lib/cn'
import { LOCALE_NAME } from '@shared/i18n/locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { FLOATING_CLASS } from '@shared/resume/constants/floating-class'
import { RESUME_LANGS, RESUME_LOCALE_BY_LANG, type ResumeLang } from '@shared/resume/constants/site'

type LanguageSwitchProps = { lang: ResumeLang; label: string }

export const LanguageSwitch: FC<LanguageSwitchProps> = ({ lang, label }) => (
    <ButtonGroup orientation='vertical' aria-label={label} className={cn('fixed right-4 bottom-14 z-40 bg-popover', FLOATING_CLASS)}>
        {RESUME_LANGS.map((code) => {
            const locale = RESUME_LOCALE_BY_LANG[code]
            const isCurrent = code === lang
            const text = code.toUpperCase()

            return (
                <Button
                    key={code}
                    asChild
                    variant='ghost'
                    size='sm'
                    className={cn(
                        'h-8 w-[calc(--spacing(8)-2px)] px-0',
                        isCurrent
                            ? 'bg-foreground text-background hover:bg-foreground hover:text-background'
                            : 'text-muted-foreground hover:text-foreground',
                    )}>
                    <Link
                        href={getLocalizedPath('resume', '/', locale)}
                        hrefLang={locale}
                        aria-label={`${text}, ${LOCALE_NAME[locale]}`}
                        aria-current={isCurrent ? 'page' : undefined}>
                        {text}
                    </Link>
                </Button>
            )
        })}
    </ButtonGroup>
)
