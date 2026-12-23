'use client'

import { useState, type CSSProperties, type FC } from 'react'
import { ChevronDown, Copy, Move, Plus, Redo2, Trash2, Undo2, Wand2 } from 'lucide-react'
import { getKeyboardBoundsU, KEY_UNIT_MM } from '@entities/kle/geometry'
import { COLOR_THEMES, applyColorTheme } from '@entities/kle/themes'
import { addMatrixCoordinateLegends, mirrorKeys, moveKeysBy, removeAllLegends } from '@entities/kle/tools'
import type { KleKey, KleKeyboard } from '@entities/kle/types'
import { KeyboardCanvas } from '@features/keyboard/keyboard-canvas'
import { KeyPropertiesPanel } from '@features/keyboard/key-properties-panel'
import { Empty } from '@sharpening/core/components/empty'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@ui/dropdown-submenu'
import { Input } from '@sharpening/core/components/input'
import { Label } from '@sharpening/core/components/label'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { Switch } from '@sharpening/core/components/switch'

const DOT_BACKDROP_STYLE: CSSProperties = {
    backgroundImage: 'radial-gradient(var(--sp-border) 1px, transparent 1px)',
    backgroundSize: '16px 16px',
    backgroundPosition: '-1px -1px',
}

type LayoutPanelProps = {
    keyboard: KleKeyboard
    selectedIndices: number[]
    resetViewToken: number
    canUndo: boolean
    canRedo: boolean
    onSelectionChange: (indices: number[]) => void
    onApplyKeys: (nextKeys: KleKey[], nextSelection: number[]) => void
    onMoveSelection: (deltaX: number, deltaY: number) => void
    onResizeSelection: (deltaWidth: number, deltaHeight: number) => void
    onDeleteSelection: () => void
    onAddKey: () => void
    onDuplicate: () => void
    onCopySelection: () => void
    onCutSelection: () => void
    onPaste: () => void
    onUndo: () => void
    onRedo: () => void
}

export const LayoutPanel: FC<LayoutPanelProps> = ({
    keyboard,
    selectedIndices,
    resetViewToken,
    canUndo,
    canRedo,
    onSelectionChange,
    onApplyKeys,
    onMoveSelection,
    onResizeSelection,
    onDeleteSelection,
    onAddKey,
    onDuplicate,
    onCopySelection,
    onCutSelection,
    onPaste,
    onUndo,
    onRedo,
}) => {
    const [moveOpen, setMoveOpen] = useState(false)
    const [moveDeltaX, setMoveDeltaX] = useState('0')
    const [moveDeltaY, setMoveDeltaY] = useState('0')
    const [moveInMm, setMoveInMm] = useState(false)

    const keyCount = keyboard.keys.length
    const selectionCount = selectedIndices.length
    const hasSelection = selectionCount > 0
    const selectedKeys = selectedIndices.map((index) => keyboard.keys[index]).filter((key): key is KleKey => Boolean(key))
    const bounds = getKeyboardBoundsU(keyboard.keys)

    const handleMatrixLegends = () => onApplyKeys(addMatrixCoordinateLegends(keyboard.keys), selectedIndices)

    const handleRemoveLegends = () =>
        onApplyKeys(removeAllLegends(keyboard.keys, hasSelection ? selectedIndices : null), hasSelection ? selectedIndices : [])

    const handleMirror = (axis: 'horizontal' | 'vertical') => {
        const mirrored = mirrorKeys(keyboard.keys, selectedIndices, axis)
        const nextSelection = mirrored.map((_, index) => index).slice(keyCount)
        onApplyKeys(mirrored, nextSelection)
    }

    const handleMoveExactly = () => {
        const rawX = Number.parseFloat(moveDeltaX)
        const rawY = Number.parseFloat(moveDeltaY)
        const deltaX = Number.isFinite(rawX) ? (moveInMm ? rawX / KEY_UNIT_MM : rawX) : 0
        const deltaY = Number.isFinite(rawY) ? (moveInMm ? rawY / KEY_UNIT_MM : rawY) : 0
        onApplyKeys(moveKeysBy(keyboard.keys, selectedIndices, deltaX, deltaY), selectedIndices)
        setMoveOpen(false)
    }

    const handleUpdateSelected = (updater: (key: KleKey) => KleKey) => {
        const selected = new Set(selectedIndices)
        onApplyKeys(
            keyboard.keys.map((key, index) => (selected.has(index) ? updater(key) : key)),
            selectedIndices,
        )
    }

    const visibleBounds = hasSelection ? getKeyboardBoundsU(selectedKeys) : bounds

    return (
        <div className='flex h-full min-h-0 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-b border-border bg-card *:shrink-0 *:border-e *:border-border'>
                <Button variant='ghost' size='bar' onClick={onAddKey}>
                    <Plus />
                    Add key
                </Button>
                <Button variant='ghost' size='bar' disabled={!hasSelection} onClick={onDuplicate}>
                    <Copy />
                    Duplicate
                </Button>
                <Button variant='ghost' size='bar' disabled={!hasSelection} onClick={onDeleteSelection}>
                    <Trash2 />
                    Delete
                </Button>

                <Button variant='ghost' size='bar-icon' disabled={!canUndo} onClick={onUndo} aria-label='Undo'>
                    <Undo2 className='size-4' />
                </Button>
                <Button variant='ghost' size='bar-icon' disabled={!canRedo} onClick={onRedo} aria-label='Redo'>
                    <Redo2 className='size-4' />
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant='ghost' size='bar'>
                            <Wand2 />
                            Tools
                            <ChevronDown className='text-muted-foreground' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' className='min-w-56'>
                        <DropdownMenuItem onSelect={handleMatrixLegends}>Add matrix coordinates as legends</DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleRemoveLegends}>
                            Remove all legends {hasSelection ? '(selection)' : '(all)'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled={!hasSelection} onSelect={() => handleMirror('horizontal')}>
                            Mirror horizontal
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!hasSelection} onSelect={() => handleMirror('vertical')}>
                            Mirror vertical
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuSub>
                            <DropdownMenuSubTrigger>Apply color theme</DropdownMenuSubTrigger>
                            <DropdownMenuSubContent className='min-w-44'>
                                {COLOR_THEMES.map((theme) => (
                                    <DropdownMenuItem
                                        key={theme.id}
                                        onSelect={() => onApplyKeys(applyColorTheme(keyboard.keys, theme), selectedIndices)}>
                                        <span>{theme.name}</span>
                                        <span className='ms-auto flex items-center gap-0.5'>
                                            {[theme.alpha.cap, theme.modifier.cap, theme.accent.cap].map((swatch, index) => (
                                                <span
                                                    key={index}
                                                    className='size-3 rounded-xs border border-border'
                                                    style={{ backgroundColor: swatch }}
                                                />
                                            ))}
                                        </span>
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuSubContent>
                        </DropdownMenuSub>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Popover open={moveOpen} onOpenChange={setMoveOpen}>
                    <PopoverTrigger asChild>
                        <Button variant='ghost' size='bar' disabled={!hasSelection}>
                            <Move />
                            Move
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align='start' className='w-64 space-y-3 p-3'>
                        <p className='text-xs font-semibold'>Move selection</p>
                        <div className='grid grid-cols-2 gap-2'>
                            <div className='space-y-1'>
                                <Label htmlFor='move-dx' className='text-2xs text-muted-foreground'>
                                    dx {moveInMm ? 'mm' : 'u'}
                                </Label>
                                <Input id='move-dx' inputMode='decimal' value={moveDeltaX} onChange={(event) => setMoveDeltaX(event.target.value)} />
                            </div>
                            <div className='space-y-1'>
                                <Label htmlFor='move-dy' className='text-2xs text-muted-foreground'>
                                    dy {moveInMm ? 'mm' : 'u'}
                                </Label>
                                <Input id='move-dy' inputMode='decimal' value={moveDeltaY} onChange={(event) => setMoveDeltaY(event.target.value)} />
                            </div>
                        </div>
                        <div className='flex items-center justify-between'>
                            <Label htmlFor='move-mm' className='text-2xs text-muted-foreground'>
                                Values in millimeters
                            </Label>
                            <Switch id='move-mm' checked={moveInMm} onCheckedChange={setMoveInMm} />
                        </div>
                        <Button size='sm' className='w-full' onClick={handleMoveExactly}>
                            Apply
                        </Button>
                    </PopoverContent>
                </Popover>
            </div>

            <div className='flex min-h-0 flex-1 flex-col lg:flex-row'>
                <div className='relative min-h-48 min-w-0 flex-1 overflow-hidden bg-background' style={DOT_BACKDROP_STYLE}>
                    <KeyboardCanvas
                        keyboard={keyboard}
                        selectedIndices={selectedIndices}
                        resetViewToken={resetViewToken}
                        onSelectionChange={onSelectionChange}
                        onMoveSelection={onMoveSelection}
                        onResizeSelection={onResizeSelection}
                        onDeleteSelection={onDeleteSelection}
                        onAddKey={onAddKey}
                        onCopySelection={onCopySelection}
                        onCutSelection={onCutSelection}
                        onPaste={onPaste}
                        className='absolute inset-0 bg-transparent'
                    />
                </div>
                <aside
                    aria-label='Key properties'
                    className='overflow-y-auto border-border bg-card max-lg:max-h-72 max-lg:border-t lg:w-72 lg:shrink-0 lg:border-s'>
                    {hasSelection ? (
                        <KeyPropertiesPanel selectedKeys={selectedKeys} onUpdateSelected={handleUpdateSelected} />
                    ) : (
                        <Empty title='No key selected' description='Click a key or drag across keys to edit them.' />
                    )}
                </aside>
            </div>

            <div className='flex h-7 shrink-0 items-center gap-4 border-t border-border bg-background px-3 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums'>
                <span className='font-medium text-foreground'>{hasSelection ? `${selectionCount} of ${keyCount} keys` : `${keyCount} keys`}</span>
                <span>
                    {visibleBounds.width.toFixed(2)} × {visibleBounds.height.toFixed(2)} u
                </span>
                <span className='max-sm:hidden'>
                    {(visibleBounds.width * KEY_UNIT_MM).toFixed(1)} × {(visibleBounds.height * KEY_UNIT_MM).toFixed(1)} mm
                </span>
                <span className='ms-auto truncate font-sans'>Drag to select. Space to pan. Scroll to zoom.</span>
            </div>
        </div>
    )
}
