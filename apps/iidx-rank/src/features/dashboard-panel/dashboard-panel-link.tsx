import type { ComponentProps, FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'

type DashboardPanelLinkProps = PropsWithChildren<Pick<ComponentProps<typeof Link>, 'href' | 'aria-label' | 'title'>> &
    Pick<ComponentProps<typeof Button>, 'size' | 'variant'>

export const DashboardPanelLink: FC<DashboardPanelLinkProps> = ({ size = 'xs', variant = 'ghost', children, ...linkProps }) => (
    <Button variant={variant} size={size} asChild>
        <Link {...linkProps}>{children}</Link>
    </Button>
)
