'use client'

import type { FC } from 'react'
import type { KleKey } from '@entities/kle/types'
import { PanelSection } from '@features/common/panel-section'
import { KeyAppearanceFields } from '@features/keyboard/key-appearance-fields'
import { KeyFlagsFields } from '@features/keyboard/key-flags-fields'
import { KeyLegendGrid } from '@features/keyboard/key-legend-grid'
import { KeyManufacturingFields } from '@features/keyboard/key-manufacturing-fields'
import { KeyPositionFields } from '@features/keyboard/key-position-fields'
import { KeyRotationFields } from '@features/keyboard/key-rotation-fields'

export type KeyPropertiesPanelProps = {
    selectedKeys: KleKey[]
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

export const KeyPropertiesPanel: FC<KeyPropertiesPanelProps> = ({ selectedKeys, onUpdateSelected }) => {
    const singleKey = selectedKeys.length === 1 ? selectedKeys[0] : null

    return (
        <>
            {singleKey && (
                <>
                    <PanelSection title='Legends' contentClassName='p-0'>
                        <KeyLegendGrid kleKey={singleKey} onUpdateSelected={onUpdateSelected} />
                    </PanelSection>
                    <PanelSection title='Position and size'>
                        <KeyPositionFields kleKey={singleKey} onUpdateSelected={onUpdateSelected} />
                    </PanelSection>
                    <PanelSection title='Rotation'>
                        <KeyRotationFields kleKey={singleKey} onUpdateSelected={onUpdateSelected} />
                    </PanelSection>
                </>
            )}
            <PanelSection title='Appearance' description={singleKey ? undefined : `${selectedKeys.length} keys`}>
                <KeyAppearanceFields selectedKeys={selectedKeys} onUpdateSelected={onUpdateSelected} />
            </PanelSection>
            <PanelSection title='Flags'>
                <KeyFlagsFields selectedKeys={selectedKeys} onUpdateSelected={onUpdateSelected} />
            </PanelSection>
            <PanelSection title='Manufacturing' className='border-b-0'>
                <KeyManufacturingFields selectedKeys={selectedKeys} onUpdateSelected={onUpdateSelected} />
            </PanelSection>
        </>
    )
}
