'use client'

import { Download, Package } from 'lucide-react'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { createProjectBundle, PROJECT_BUNDLE_FILE_NAMES } from '@entities/keyboard-studio/bundle/project-bundle'
import { buildKeyboardSummary } from '@entities/keyboard-studio/kle/summary'
import type { KleKeyboard, KleMetadata } from '@entities/keyboard-studio/kle/types'
import { buildWiringDiagram, wiringDiagramToSvg } from '@entities/keyboard-studio/pcb/wiring-diagram'
import { InventoryTable } from '@features/keyboard-studio/inventory-table/inventory-table'
import { WiringDrawing } from '@features/keyboard-studio/wiring-drawing/wiring-drawing'
import { WiringLegend } from '@features/keyboard-studio/wiring-drawing/wiring-legend'
import { downloadBlob } from '@shared/lib/download-blob'
import { createZipWriter } from '@shared/lib/zip/write-zip'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { FactTiles } from '@shared/ui/fact-tiles'
import { Section } from '@shared/ui/section'
import { MetadataForm } from '@widgets/keyboard-studio/build-panel/metadata-form'

export type BuildPanelProps = {
    keyboard: KleKeyboard
    onSaveMeta: (meta: KleMetadata) => void
}

const WIRING_FILE = { name: 'wiring-diagram.svg', type: 'image/svg+xml' } as const
const BUNDLE_FILE_NAME = 'keyboard-project.zip'

export const BuildPanel: FC<BuildPanelProps> = ({ keyboard, onSaveMeta }) => {
    const summary = buildKeyboardSummary(keyboard)
    const diagram = buildWiringDiagram(keyboard)
    const hasKeys = diagram.nodes.length > 0
    const stabilizerCount = summary.stabilizers.reduce((sum, { count }) => sum + count, 0)

    const summaryTiles = [
        { id: 'total-keys', label: 'Total keys', value: summary.totalKeys, isMuted: summary.totalKeys === 0 },
        { id: 'switches', label: 'Switches', value: summary.switchCount, isMuted: summary.switchCount === 0 },
        { id: 'encoders', label: 'Encoders', value: summary.encoderCount, isMuted: summary.encoderCount === 0 },
        { id: 'diodes', label: 'Diodes', value: summary.diodeCount, isMuted: summary.diodeCount === 0 },
        { id: 'matrix', label: 'Matrix', value: `${summary.rows} × ${summary.cols}`, isMuted: summary.rows === 0 },
        { id: 'stabilizers', label: 'Stabilizers', value: stabilizerCount, isMuted: stabilizerCount === 0 },
        { id: 'size-u', label: 'Size (u)', value: `${summary.widthU} × ${summary.heightU}`, isMuted: summary.widthU === 0 },
        {
            id: 'size-mm',
            label: 'Size (mm)',
            value: `${summary.widthMm.toFixed(1)} × ${summary.heightMm.toFixed(1)}`,
            isMuted: summary.widthMm === 0,
        },
    ]

    const handleWiringDownload = () => {
        downloadBlob(new Blob([wiringDiagramToSvg(diagram)], { type: WIRING_FILE.type }), WIRING_FILE.name)
        toast.success(`Downloaded ${WIRING_FILE.name}`)
    }

    const handleBundleDownload = async () => {
        try {
            const zip = createZipWriter()
            const createdAt = new Date()
            for (const { name, data } of createProjectBundle(keyboard)) await zip.add(name, new Blob([data]), createdAt)
            downloadBlob(zip.finish(), BUNDLE_FILE_NAME)
            toast.success('Downloaded project bundle')
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Failed to build project bundle')
        }
    }

    return (
        <div data-slot='build-panel' className='flex flex-col'>
            <div className='grid border-b border-border lg:grid-cols-2'>
                <Section title='Build summary' className='lg:border-e lg:border-b-0' contentClassName='overflow-hidden'>
                    <FactTiles size='value' items={summaryTiles} className='-mb-px grid-cols-2 border-b 2xl:grid-cols-4' />
                </Section>
                <Section
                    title='Bill of materials'
                    contentClassName='grid flex-none divide-y divide-border sm:flex-1 sm:grid-cols-2 sm:divide-x sm:divide-y-0'>
                    <InventoryTable
                        title='Keycaps'
                        emptyTitle='No keycaps in this layout'
                        rows={summary.keycaps.map(({ widthU, heightU, count }) => ({ label: `${widthU}u × ${heightU}u`, count }))}
                    />
                    <InventoryTable title='Stabilizers' emptyTitle='No stabilizers required' rows={summary.stabilizers} />
                </Section>
            </div>
            <Section
                title='Handwire wiring diagram'
                end={<BarButton label={WIRING_FILE.name} icon={<Download />} disabled={!hasKeys} onClick={handleWiringDownload} />}>
                {hasKeys ? (
                    <>
                        <WiringDrawing diagram={diagram} />
                        <WiringLegend rowCount={diagram.rowCount} columnCount={diagram.colCount} />
                    </>
                ) : (
                    <EmptyState size='section' title='No wiring diagram' description='Add keys to generate a wiring diagram' />
                )}
            </Section>
            <div className='grid border-b border-border lg:grid-cols-2'>
                <Section title='Keyboard metadata' className='lg:border-e lg:border-b-0' contentClassName='p-3.5'>
                    <MetadataForm meta={keyboard.meta} onSave={onSaveMeta} />
                </Section>
                <Section title='Project bundle' contentClassName='items-start gap-3 p-3.5'>
                    <p className='text-xs leading-relaxed text-muted-foreground'>
                        {`Bundles ${PROJECT_BUNDLE_FILE_NAMES.join(', ')} using the default plate and PCB options.`}
                    </p>
                    <Button size='sm' disabled={!hasKeys} onClick={handleBundleDownload}>
                        <Package aria-hidden='true' />
                        Download project bundle (.zip)
                    </Button>
                </Section>
            </div>
        </div>
    )
}
