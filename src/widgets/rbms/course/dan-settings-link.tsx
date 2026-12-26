import type { FC, PropsWithChildren } from 'react'
import { Link } from '@shared/i18n/navigation'
import { DAN_SETTINGS_PATH } from '@shared/rbms/constants/route'

export const DanSettingsLink: FC<PropsWithChildren> = ({ children }) => (
    <Link
        href={DAN_SETTINGS_PATH}
        className='text-foreground underline underline-offset-2 outline-none hover:no-underline focus-visible:ring-1 focus-visible:ring-ring'>
        {children}
    </Link>
)
