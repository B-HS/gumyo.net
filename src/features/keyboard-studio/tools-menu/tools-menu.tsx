'use client'

import { ChevronDown, Wand2 } from 'lucide-react'
import type { FC } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import type { KeysEdit } from '@entities/keyboard-studio/kle/studio-document'
import { applyColorTheme, COLOR_THEMES, type ColorTheme } from '@entities/keyboard-studio/kle/themes'
import { addMatrixCoordinateLegends, mirrorKeys, removeAllLegends } from '@entities/keyboard-studio/kle/tools'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { DropdownSubmenu } from '@shared/keyboard-studio/ui/dropdown-submenu'
import { BarButton } from '@shared/ui/bar-button'
import { ColorSwatch } from '@shared/ui/color-swatch'

export type ToolsMenuProps = {
    hasSelection: boolean
    onEditKeys: (edit: KeysEdit) => void
}

const NARROW_MEDIA_QUERY = '(max-width: 639px)'
const THEME_MENU_LABEL = 'Apply color theme'
const THEME_SWATCHES = ['alpha', 'modifier', 'accent'] as const

const addCoordinates: KeysEdit = (keys, selection) => ({ keys: addMatrixCoordinateLegends(keys), selection: [...selection] })

const removeLegends: KeysEdit = (keys, selection) => ({
    keys: removeAllLegends(keys, selection.length > 0 ? selection : null),
    selection: [...selection],
})

const createMirrorEdit =
    (axis: Parameters<typeof mirrorKeys>[2]): KeysEdit =>
    (keys, selection) => {
        if (selection.length === 0) return null
        const mirrored = mirrorKeys(keys, selection, axis)
        return { keys: mirrored, selection: mirrored.map((_, index) => index).slice(keys.length) }
    }

const createThemeEdit =
    (theme: ColorTheme): KeysEdit =>
    (keys, selection) => ({ keys: applyColorTheme(keys, theme), selection: [...selection] })

/** Tools of the layout. Below 640px a submenu has no room on either side, so the color themes are listed in the menu itself. */
export const ToolsMenu: FC<ToolsMenuProps> = ({ hasSelection, onEditKeys }) => {
    const isNarrow = useMediaQuery(NARROW_MEDIA_QUERY)

    const themeItems = COLOR_THEMES.map((theme) => (
        <DropdownMenuItem key={theme.id} onSelect={() => onEditKeys(createThemeEdit(theme))}>
            {theme.name}
            <span className='ms-auto flex items-center gap-0.5'>
                {THEME_SWATCHES.map((group) => (
                    <ColorSwatch key={group} size={8} style={{ backgroundColor: theme[group].cap }} />
                ))}
            </span>
        </DropdownMenuItem>
    ))

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <BarButton label='Tools' icon={<Wand2 />} trailing={<ChevronDown />} line='end' isCollapsible />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='min-w-56'>
                <DropdownMenuItem onSelect={() => onEditKeys(addCoordinates)}>Add matrix coordinates as legends</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onEditKeys(removeLegends)}>
                    {`Remove all legends ${hasSelection ? '(selection)' : '(all)'}`}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={!hasSelection} onSelect={() => onEditKeys(createMirrorEdit('horizontal'))}>
                    Mirror horizontal
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!hasSelection} onSelect={() => onEditKeys(createMirrorEdit('vertical'))}>
                    Mirror vertical
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {isNarrow ? (
                    <>
                        <DropdownMenuLabel>{THEME_MENU_LABEL}</DropdownMenuLabel>
                        {themeItems}
                    </>
                ) : (
                    <DropdownSubmenu label={THEME_MENU_LABEL}>{themeItems}</DropdownSubmenu>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
