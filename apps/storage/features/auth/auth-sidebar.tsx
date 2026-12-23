'use client'

import { useT } from '@shared/provider/i18n-provider'
import { BrandMark } from '@shared/ui/brand-mark'

const AuthSidebar = () => {
    const { t } = useT()

    return (
        <aside className='hidden flex-col justify-between border-e border-border bg-sidebar p-8 lg:flex'>
            <span className='inline-flex items-center gap-2 text-xs font-semibold tracking-tight'>
                <BrandMark />
            </span>
            <p className='max-w-sm text-sm leading-relaxed text-muted-foreground'>{t.authLayoutDescription}</p>
        </aside>
    )
}

export { AuthSidebar }
