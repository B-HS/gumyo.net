'use client'

import { Copy, Plus, Redo2, Trash2, Undo2 } from 'lucide-react'
import { type FC, useState } from 'react'
import { updateSelection } from '@entities/keyboard-studio/kle/edit'
import { getKeyboardBoundsU, KEY_UNIT_MM } from '@entities/keyboard-studio/kle/geometry'
import type { KeysEdit } from '@entities/keyboard-studio/kle/studio-document'
import { moveKeysBy } from '@entities/keyboard-studio/kle/tools'
import type { KleKey, KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { KeyPropertiesPanel } from '@features/keyboard-studio/keyboard/key-properties-panel'
import { KeyboardCanvas } from '@features/keyboard-studio/keyboard/keyboard-canvas'
import { MovePopover } from '@features/keyboard-studio/move-popover/move-popover'
import { StatusBar } from '@features/keyboard-studio/status-bar/status-bar'
import { ToolsMenu } from '@features/keyboard-studio/tools-menu/tools-menu'
import { getKeyUnit } from '@shared/keyboard-studio/lib/get-key-unit'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { RatioText } from '@shared/ui/ratio-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type LayoutPanelProps = {
    keyboard: KleKeyboard
    selectedIndices: readonly number[]
    resetViewToken: number
    canUndo: boolean
    canRedo: boolean
    getKeys: () => KleKey[]
    getSelection: () => readonly number[]
    onSelectionChange: (indices: number[]) => void
    onEditKeys: (edit: KeysEdit) => void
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

type KeyUpdater = (key: KleKey) => KleKey

type KeyPreview = { updater: KeyUpdater; keyboard: KleKeyboard; selectedIndices: readonly number[] }

const createMoveEdit =
    (deltaX: number, deltaY: number): KeysEdit =>
    (keys, selection) => ({ keys: moveKeysBy(keys, selection, deltaX, deltaY), selection: [...selection] })

/**
 * Keyboard tab. `getKeys` and `getSelection` return the values of the store at the time of the call, which can be newer than the rendered ones.
 * Keep `keyboard` and `selectedIndices` the same objects until they change, because a color preview is dropped once either of them is replaced.
 */
export const LayoutPanel: FC<LayoutPanelProps> = ({
    keyboard,
    selectedIndices,
    resetViewToken,
    canUndo,
    canRedo,
    getKeys,
    getSelection,
    onSelectionChange,
    onEditKeys,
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
    const [preview, setPreview] = useState<KeyPreview | null>(null)

    const hasSelection = selectedIndices.length > 0
    const selectedKeys = selectedIndices.map((index) => keyboard.keys[index]).filter((key) => key !== undefined)
    const visibleBounds = getKeyboardBoundsU(hasSelection ? selectedKeys : keyboard.keys)

    const hasPreview = preview?.keyboard === keyboard && preview.selectedIndices === selectedIndices
    const previewKeys = hasPreview ? updateSelection(preview.updater)(keyboard.keys, selectedIndices)?.keys : undefined
    const drawnKeyboard = previewKeys ? { ...keyboard, keys: previewKeys } : keyboard

    const handlePreviewSelected = (updater: KeyUpdater | null) => setPreview(updater && { updater, keyboard, selectedIndices })

    return (
        <div data-slot='layout-panel' className='flex h-full min-h-0 flex-col'>
            <BarStrip role='group' aria-label='Layout tools' className='h-sub-bar shrink-0 border-b border-border bg-card'>
                <BarButton label='Add key' icon={<Plus />} line='end' isCollapsible onClick={onAddKey} />
                <BarButton label='Duplicate' icon={<Copy />} line='end' isCollapsible disabled={!hasSelection} onClick={onDuplicate} />
                <BarButton label='Delete' icon={<Trash2 />} line='end' isCollapsible isBlocked={!hasSelection} onClick={onDeleteSelection} />
                <BarIconButton label='Undo' line='end' shortcut={{ shortcutKey: 'Z' }} disabled={!canUndo} onClick={onUndo}>
                    <Undo2 aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label='Redo' line='end' shortcut={{ shortcutKey: 'Z', hasShiftModifier: true }} disabled={!canRedo} onClick={onRedo}>
                    <Redo2 aria-hidden='true' />
                </BarIconButton>
                <ToolsMenu hasSelection={hasSelection} onEditKeys={onEditKeys} />
                <MovePopover isDisabled={!hasSelection} onMove={(deltaX, deltaY) => onEditKeys(createMoveEdit(deltaX, deltaY))} />
            </BarStrip>
            <div className='flex min-h-0 flex-1 flex-col lg:flex-row'>
                <div className='relative min-h-48 min-w-0 flex-1 overflow-hidden'>
                    <KeyboardCanvas
                        keyboard={drawnKeyboard}
                        selectedIndices={[...selectedIndices]}
                        resetViewToken={resetViewToken}
                        getKeys={getKeys}
                        getSelection={() => [...getSelection()]}
                        onSelectionChange={onSelectionChange}
                        onMoveSelection={onMoveSelection}
                        onResizeSelection={onResizeSelection}
                        onDeleteSelection={onDeleteSelection}
                        onAddKey={onAddKey}
                        onCopySelection={onCopySelection}
                        onCutSelection={onCutSelection}
                        onPaste={onPaste}
                        className='absolute inset-0'
                    />
                </div>
                <aside
                    aria-label='Key properties'
                    className='flex min-h-0 flex-col border-border bg-card max-lg:max-h-72 max-lg:border-t lg:w-72 lg:shrink-0 lg:border-s'>
                    <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
                        {hasSelection ? (
                            <KeyPropertiesPanel
                                selectedKeys={selectedKeys}
                                onUpdateSelected={(updater) => onEditKeys(updateSelection(updater))}
                                onPreviewSelected={handlePreviewSelected}
                            />
                        ) : (
                            <EmptyState
                                title='No key selected'
                                description='Click a key or drag across keys to edit them.'
                                size='section'
                                className='flex-1'
                            />
                        )}
                    </ScrollFrame>
                </aside>
            </div>
            <StatusBar>
                {hasSelection ? (
                    <RatioText value={selectedKeys.length} total={keyboard.keys.length} unit={getKeyUnit(keyboard.keys.length)} />
                ) : (
                    <CountText value={keyboard.keys.length} unit={` ${getKeyUnit(keyboard.keys.length)}`} />
                )}
                <DimensionText width={visibleBounds.width.toFixed(2)} height={visibleBounds.height.toFixed(2)} unit='u' />
                <span className='flex max-sm:hidden'>
                    <DimensionText
                        width={(visibleBounds.width * KEY_UNIT_MM).toFixed(1)}
                        height={(visibleBounds.height * KEY_UNIT_MM).toFixed(1)}
                        unit='mm'
                    />
                </span>
                <span className='ms-auto min-w-0 truncate text-muted-foreground'>Drag to select. Space to pan. Scroll to zoom.</span>
            </StatusBar>
        </div>
    )
}
