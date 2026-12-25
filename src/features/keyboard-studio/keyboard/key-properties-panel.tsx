'use client'

import type { FC } from 'react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { KeyAppearanceFields } from '@features/keyboard-studio/keyboard/key-appearance-fields'
import { KeyFlagsFields } from '@features/keyboard-studio/keyboard/key-flags-fields'
import { KeyLegendGrid } from '@features/keyboard-studio/keyboard/key-legend-grid'
import { KeyManufacturingFields } from '@features/keyboard-studio/keyboard/key-manufacturing-fields'
import { KeyPositionFields } from '@features/keyboard-studio/keyboard/key-position-fields'
import { KeyRotationFields } from '@features/keyboard-studio/keyboard/key-rotation-fields'
import { Section } from '@shared/ui/section'

type KeyPropertiesPanelProps = {
    selectedKeys: KleKey[]
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
    onPreviewSelected?: (updater: ((key: KleKey) => KleKey) | null) => void
}

const FIELDS_CLASS = 'gap-3 p-3.5'

/**
 * Fields of the selected keys. `onPreviewSelected` receives the change to draw while a color is being dragged, and `null` once a change is committed.
 */
export const KeyPropertiesPanel: FC<KeyPropertiesPanelProps> = ({ selectedKeys, onUpdateSelected, onPreviewSelected }) => {
    const singleKey = selectedKeys.length === 1 ? selectedKeys[0] : null

    const handleUpdateSelected = (updater: (key: KleKey) => KleKey) => {
        onPreviewSelected?.(null)
        onUpdateSelected(updater)
    }

    return (
        <>
            {singleKey ? (
                <>
                    <Section title='Legends'>
                        <KeyLegendGrid kleKey={singleKey} onUpdateSelected={handleUpdateSelected} onPreviewSelected={onPreviewSelected} />
                    </Section>
                    <Section title='Position and size' contentClassName={FIELDS_CLASS}>
                        <KeyPositionFields kleKey={singleKey} onUpdateSelected={handleUpdateSelected} />
                    </Section>
                    <Section title='Rotation' contentClassName={FIELDS_CLASS}>
                        <KeyRotationFields kleKey={singleKey} onUpdateSelected={handleUpdateSelected} />
                    </Section>
                </>
            ) : null}
            <Section title='Appearance' count={singleKey ? undefined : selectedKeys.length} countUnit=' keys' contentClassName={FIELDS_CLASS}>
                <KeyAppearanceFields selectedKeys={selectedKeys} onUpdateSelected={handleUpdateSelected} onPreviewSelected={onPreviewSelected} />
            </Section>
            <Section title='Flags' contentClassName={FIELDS_CLASS}>
                <KeyFlagsFields selectedKeys={selectedKeys} onUpdateSelected={handleUpdateSelected} />
            </Section>
            <Section title='Manufacturing' contentClassName={FIELDS_CLASS}>
                <KeyManufacturingFields selectedKeys={selectedKeys} onUpdateSelected={handleUpdateSelected} />
            </Section>
        </>
    )
}
