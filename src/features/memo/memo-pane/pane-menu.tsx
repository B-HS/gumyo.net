import { Ellipsis } from 'lucide-react'
import type { FC } from 'react'
import { ActionMenu, type ActionMenuProps } from '@shared/ui/action-menu'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'

type PaneMenuProps = Pick<BarIconButtonProps, 'label' | 'isWide' | 'line' | 'className'> & Pick<ActionMenuProps, 'items'>

/** The three dots in a bar, with all that the bar has no room for. */
export const PaneMenu: FC<PaneMenuProps> = ({ items, ...button }) => (
    <ActionMenu
        trigger={
            <BarIconButton {...button}>
                <Ellipsis aria-hidden='true' />
            </BarIconButton>
        }
        items={items}
    />
)
