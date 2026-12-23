'use client'

import { useT } from '@shared/provider/i18n-provider'

const LandingFooter = () => {
    const { t } = useT()

    return (
        <footer className='flex h-sub-bar shrink-0 items-center border-t border-border bg-sidebar px-6 text-2xs text-muted-foreground'>
            <p>{t.footerCopyright}</p>
        </footer>
    )
}

export { LandingFooter }
