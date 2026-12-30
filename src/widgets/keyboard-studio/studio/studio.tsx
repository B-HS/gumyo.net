'use client'

import { type FC, useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { addKey, deleteSelection, duplicateSelection, resizeSelection, translateSelection } from '@entities/keyboard-studio/kle/edit'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { KLE_PRESETS } from '@entities/keyboard-studio/kle/presets'
import { changeText, editMetadata, type KeysEdit, loadText, parseText, redo, selectKeys, undo } from '@entities/keyboard-studio/kle/studio-document'
import type { KleMetadata } from '@entities/keyboard-studio/kle/types'
import { useDebounce } from '@shared/hooks/use-debounce'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useMediaQuery } from '@shared/hooks/use-media-query'
import { Resizable } from '@shared/keyboard-studio/ui/resizable'
import { EmptyState } from '@shared/ui/empty-state'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { BuildPanel } from '@widgets/keyboard-studio/build-panel/build-panel'
import { JsonEditorPanel } from '@widgets/keyboard-studio/json-editor/json-editor-panel'
import { LayoutPanel } from '@widgets/keyboard-studio/layout-panel/layout-panel'
import { PcbPanel } from '@widgets/keyboard-studio/pcb-panel/pcb-panel'
import { PlatePanel } from '@widgets/keyboard-studio/plate-panel/plate-panel'
import { StudioHeader } from '@widgets/keyboard-studio/studio-header/studio-header'
import { createStudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'
import { type StudioTab, TabStats } from '@widgets/keyboard-studio/studio/tab-stats'
import { useKeyClipboard } from '@widgets/keyboard-studio/studio/use-key-clipboard'
import { useShareLink } from '@widgets/keyboard-studio/studio/use-share-link'

const PARSE_DEBOUNCE_MS = 250
const NARROW_VIEWPORT_QUERY = '(max-width: 1023px)'
const PREVIEW_MIN_SIZE = '40%'
const PANE_SIZES = {
    horizontal: { editor: '32%', editorMin: '24%', preview: '68%' },
    vertical: { editor: '40%', editorMin: '25%', preview: '60%' },
} as const

const STUDIO_TABS: readonly { value: StudioTab; label: string }[] = [
    { value: 'keyboard', label: 'Keyboard' },
    { value: 'plate', label: 'Plate' },
    { value: 'pcb', label: 'PCB' },
    { value: 'build', label: 'Build' },
]

const TAB_CONTENT_CLASS_NAME = 'h-full data-[state=inactive]:hidden'

const DEFAULT_PRESET = KLE_PRESETS.find(({ id }) => id === 'ansi-60') ?? KLE_PRESETS[0]
const INITIAL_JSON = formatKleJson(DEFAULT_PRESET.raw)

export const Studio: FC = () => {
    const [store] = useState(() => createStudioStore(INITIAL_JSON))
    const [activeTab, setActiveTab] = useState<StudioTab>('keyboard')

    const { rawJson, keyboard, selectedIndices, error, undoStack, redoStack, viewResetToken } = useSyncExternalStore(
        store.subscribe,
        store.getDocument,
    )
    const debouncedJson = useDebounce(rawJson, PARSE_DEBOUNCE_MS)
    const orientation = useMediaQuery(NARROW_VIEWPORT_QUERY) ? 'vertical' : 'horizontal'
    const paneSizes = PANE_SIZES[orientation]
    const waitingState = <EmptyState title='Waiting for a valid layout' className='h-full' />

    const handleEditKeys = (edit: KeysEdit) => {
        const reason = store.editKeys(edit)
        if (reason) toast.error(reason)
    }

    const handleUndo = () => store.update(undo)

    const handleRedo = () => store.update(redo)

    const handleLoadRaw = (nextJson: string) => {
        store.update((current) => loadText(current, nextJson))
        return { ok: store.getDocument().error === null }
    }

    const handleSaveMeta = (meta: KleMetadata) => store.update((current) => editMetadata(current, meta))

    const handleTabChange = (value: string) => {
        const nextTab = STUDIO_TABS.find((tab) => tab.value === value)
        if (nextTab) setActiveTab(nextTab.value)
    }

    const { copySelection, cutSelection, paste } = useKeyClipboard(store, handleEditKeys)

    useShareLink(store)

    useKeyboardShortcut([
        { key: 'z', hasModifier: true, isRepeatable: true, onTrigger: handleUndo },
        { key: 'z', hasModifier: true, hasShift: true, isRepeatable: true, onTrigger: handleRedo },
        { key: 'y', hasModifier: true, isRepeatable: true, onTrigger: handleRedo },
    ])

    useEffect(() => store.update(parseText), [store, debouncedJson])

    return (
        <div data-slot='studio' className='flex h-dvh flex-col overflow-hidden bg-background text-foreground'>
            <StudioHeader rawJson={rawJson} onLoadRaw={handleLoadRaw} />
            <main className='min-h-0 flex-1'>
                <Resizable
                    orientation={orientation}
                    handleLabel='Resize editor'
                    first={{
                        defaultSize: paneSizes.editor,
                        minSize: paneSizes.editorMin,
                        content: (
                            <JsonEditorPanel
                                value={rawJson}
                                onChange={(next) => store.update((current) => changeText(current, next))}
                                keyboard={keyboard}
                                error={error}
                            />
                        ),
                    }}
                    second={{
                        defaultSize: paneSizes.preview,
                        minSize: PREVIEW_MIN_SIZE,
                        content: (
                            <Tabs value={activeTab} onValueChange={handleTabChange} className='h-full min-h-0 bg-background'>
                                <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-card'>
                                    <TabsList aria-label='Studio views' className='h-full border-b-0 bg-transparent'>
                                        {STUDIO_TABS.map(({ value, label }) => (
                                            <TabsTrigger key={value} value={value}>
                                                {label}
                                            </TabsTrigger>
                                        ))}
                                    </TabsList>
                                    {keyboard ? <TabStats tab={activeTab} keyboard={keyboard} /> : null}
                                </div>
                                <div className='min-h-0 flex-1'>
                                    <TabsContent forceMount value='keyboard' className='h-full data-[state=inactive]:hidden'>
                                        {keyboard ? (
                                            <LayoutPanel
                                                keyboard={keyboard}
                                                selectedIndices={selectedIndices}
                                                resetViewToken={viewResetToken}
                                                canUndo={undoStack.length > 0}
                                                canRedo={redoStack.length > 0}
                                                getKeys={() => store.getDocument().keyboard?.keys ?? []}
                                                getSelection={() => store.getDocument().selectedIndices}
                                                onSelectionChange={(indices) => store.update((current) => selectKeys(current, indices))}
                                                onEditKeys={handleEditKeys}
                                                onMoveSelection={(deltaX, deltaY) => handleEditKeys(translateSelection(deltaX, deltaY))}
                                                onResizeSelection={(deltaWidth, deltaHeight) =>
                                                    handleEditKeys(resizeSelection(deltaWidth, deltaHeight))
                                                }
                                                onDeleteSelection={() => handleEditKeys(deleteSelection)}
                                                onAddKey={() => handleEditKeys(addKey)}
                                                onDuplicate={() => handleEditKeys(duplicateSelection)}
                                                onCopySelection={copySelection}
                                                onCutSelection={cutSelection}
                                                onPaste={paste}
                                                onUndo={handleUndo}
                                                onRedo={handleRedo}
                                            />
                                        ) : (
                                            waitingState
                                        )}
                                    </TabsContent>
                                    <TabsContent forceMount value='plate' tabIndex={-1} className={TAB_CONTENT_CLASS_NAME}>
                                        <ScrollFrame
                                            orientation='both'
                                            tabIndex={0}
                                            className='h-full'
                                            viewportClassName='block'
                                            contentClassName='contents'>
                                            {keyboard ? <PlatePanel keyboard={keyboard} /> : waitingState}
                                        </ScrollFrame>
                                    </TabsContent>
                                    <TabsContent forceMount value='pcb' tabIndex={-1} className={TAB_CONTENT_CLASS_NAME}>
                                        <ScrollFrame
                                            orientation='both'
                                            tabIndex={0}
                                            className='h-full'
                                            viewportClassName='block'
                                            contentClassName='contents'>
                                            {keyboard ? <PcbPanel keyboard={keyboard} /> : waitingState}
                                        </ScrollFrame>
                                    </TabsContent>
                                    <TabsContent forceMount value='build' tabIndex={-1} className={TAB_CONTENT_CLASS_NAME}>
                                        <ScrollFrame
                                            orientation='both'
                                            tabIndex={0}
                                            className='h-full'
                                            viewportClassName='block'
                                            contentClassName='contents'>
                                            {keyboard ? <BuildPanel keyboard={keyboard} onSaveMeta={handleSaveMeta} /> : waitingState}
                                        </ScrollFrame>
                                    </TabsContent>
                                </div>
                            </Tabs>
                        ),
                    }}
                />
            </main>
        </div>
    )
}
