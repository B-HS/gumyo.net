'use client'

import { Download } from 'lucide-react'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { plateToDxf } from '@entities/keyboard-studio/plate/export-dxf'
import { plateToJscadScript } from '@entities/keyboard-studio/plate/export-jscad'
import { plateToStl } from '@entities/keyboard-studio/plate/export-stl'
import { plateToSvg } from '@entities/keyboard-studio/plate/export-svg'
import { buildPlate, getUsableKeys, isKeyStabilized } from '@entities/keyboard-studio/plate/generate'
import { DEFAULT_PLATE_OPTIONS, type PlateGeometry, type PlateOptions as PlateOptionValues } from '@entities/keyboard-studio/plate/types'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { PlateDrawing } from '@features/keyboard-studio/plate-drawing/plate-drawing'
import { downloadBlob } from '@shared/lib/download-blob'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { FactList } from '@shared/ui/fact-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { Section } from '@shared/ui/section'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { PlateMeshPreview } from '@widgets/keyboard-studio/plate-panel/plate-mesh-preview'
import { PlateOptions } from '@widgets/keyboard-studio/plate-panel/plate-options'

export type PlatePanelProps = { keyboard: KleKeyboard }

type ViewMode = '2d' | '3d'

type PlateFile = {
    name: string
    type: string
    variant: 'default' | 'outline'
    createParts: (plate: PlateGeometry, thicknessMm: number) => BlobPart[]
}

const VIEW_MODE_OPTIONS = [
    { value: '2d', label: '2D', ariaLabel: '2D preview' },
    { value: '3d', label: '3D', ariaLabel: '3D preview' },
] as const

const PLATE_FILES: readonly PlateFile[] = [
    { name: 'plate.stl', type: 'model/stl', variant: 'default', createParts: plateToStl },
    { name: 'plate.dxf', type: 'application/dxf', variant: 'outline', createParts: (plate) => [plateToDxf(plate)] },
    { name: 'plate.svg', type: 'image/svg+xml', variant: 'outline', createParts: (plate) => [plateToSvg(plate)] },
    {
        name: 'plate.jscad',
        type: 'application/javascript',
        variant: 'outline',
        createParts: (plate, thicknessMm) => [plateToJscadScript(plate, thicknessMm)],
    },
]

export const PlatePanel: FC<PlatePanelProps> = ({ keyboard }) => {
    const [options, setOptions] = useState<PlateOptionValues>(DEFAULT_PLATE_OPTIONS)
    const [viewMode, setViewMode] = useState<ViewMode>('2d')

    const usableKeys = getUsableKeys(keyboard.keys)
    const plate = usableKeys.length > 0 ? buildPlate(keyboard.keys, options) : null
    const stabilizerPairCount = usableKeys.filter((key) => isKeyStabilized(key, options)).length

    const summaryItems = [
        {
            id: 'size',
            label: 'Size',
            value: <DimensionText width={(plate?.widthMm ?? 0).toFixed(1)} height={(plate?.heightMm ?? 0).toFixed(1)} unit='mm' />,
        },
        { id: 'cutouts', label: 'Cutouts', value: <CountText value={usableKeys.length} /> },
        { id: 'stabilizer-pairs', label: 'Stabilizer pairs', value: <CountText value={stabilizerPairCount} /> },
    ]

    const handleOptionsChange = (changes: Partial<PlateOptionValues>) => setOptions((previous) => ({ ...previous, ...changes }))

    const handleDownload = ({ name, type, createParts }: PlateFile) => {
        if (!plate) return
        try {
            downloadBlob(new Blob(createParts(plate, options.thickness), { type }), name)
            toast.success(`Downloaded ${name}`)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : `Failed to generate ${name}`)
        }
    }

    const renderPreview = () => {
        if (!plate) return <EmptyState title='No keys to cut' description='Add keys to preview the plate' className='bg-sidebar' />
        if (viewMode === '3d') return <PlateMeshPreview keys={keyboard.keys} options={options} />
        return <PlateDrawing plate={plate} />
    }

    return (
        <div data-slot='plate-panel' className='flex min-h-full flex-col lg:h-full lg:flex-row'>
            <Section
                title='Preview'
                className='flex-1 border-b-0'
                end={
                    <SegmentedControl variant='flush' aria-label='Preview mode' options={VIEW_MODE_OPTIONS} value={viewMode} onChange={setViewMode} />
                }>
                {renderPreview()}
            </Section>
            <aside aria-label='Plate options' className='flex shrink-0 flex-col border-border bg-card max-lg:border-t lg:w-80 lg:border-s'>
                <ScrollFrame className='flex-1' viewportClassName='max-lg:overflow-visible'>
                    <Section title='Summary'>
                        <FactList items={summaryItems} />
                    </Section>
                    <PlateOptions options={options} onChange={handleOptionsChange} />
                    <Section title='Download' contentClassName='gap-2 p-3.5'>
                        {PLATE_FILES.map((plateFile) => (
                            <Button
                                key={plateFile.name}
                                size='sm'
                                variant={plateFile.variant}
                                disabled={!plate}
                                onClick={() => handleDownload(plateFile)}>
                                <Download aria-hidden='true' />
                                {plateFile.name}
                            </Button>
                        ))}
                    </Section>
                </ScrollFrame>
            </aside>
        </div>
    )
}
