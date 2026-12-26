import type { ComponentProps, FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { BarButton } from '@shared/ui/bar-button'

type FolderMenuButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'asChild'> & {
    placement: 'bar' | 'button'
    icon: ReactNode
    label: string
    /** Makes the button a link. */
    href?: string
}

/** The button of `AddToFolderMenu` in either place. Below 640px only the icon shows. */
export const FolderMenuButton: FC<FolderMenuButtonProps> = ({ placement, icon, label, href, ...props }) => {
    if (placement === 'bar') return <BarButton {...props} isCollapsible icon={icon} label={label} href={href} linkComponent={Link} />

    const content = (
        <>
            {icon}
            <span className='max-sm:hidden'>{label}</span>
        </>
    )

    return (
        <Button
            {...props}
            asChild={href !== undefined}
            type={href === undefined ? 'button' : undefined}
            variant='outline'
            size='sm'
            aria-label={label}>
            {href === undefined ? content : <Link href={href}>{content}</Link>}
        </Button>
    )
}
