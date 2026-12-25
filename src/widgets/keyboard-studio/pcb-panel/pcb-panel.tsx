'use client'

import { Box, Download } from 'lucide-react'
import { type FC, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { generateKicadPcb } from '@entities/keyboard-studio/pcb/generate-kicad'
import { buildPcbPreview } from '@entities/keyboard-studio/pcb/pcb-preview'
import { DEFAULT_PCB_OPTIONS, type PcbOptions as PcbOptionValues } from '@entities/keyboard-studio/pcb/types'
import { generateKicadPro, generateKicadSch } from '@entities/keyboard-studio/sch/generate-kicad-sch'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { KicadRenderSection } from '@features/keyboard-studio/kicad-render/kicad-render-section'
import { PcbDrawing, type PcbLayers } from '@features/keyboard-studio/pcb-drawing/pcb-drawing'
import { getKeyUnit } from '@shared/keyboard-studio/lib/get-key-unit'
import { downloadBlob } from '@shared/lib/download-blob'
import { BusyButton } from '@shared/ui/busy-button'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'
import { SwitchField } from '@shared/ui/switch-field'
import { PcbOptions } from '@widgets/keyboard-studio/pcb-panel/pcb-options'
import { useKicadRender } from '@widgets/keyboard-studio/pcb-panel/use-kicad-render'

export type PcbPanelProps = { keyboard: KleKeyboard }

type KicadFile = {
    name: string
    type: string
    createText: (keyboard: KleKeyboard, options: PcbOptionValues) => string
}

const PROJECT_NAME = 'keyboard'
const DEFAULT_LAYERS: PcbLayers = { hasRatsnest: true, hasReferences: true, hasMatrix: false }
const NOTE_CLASS_NAME = 'text-2xs leading-4 text-muted-foreground'

const STATUS_MESSAGE = {
    idle: null,
    rendering: 'Rendering',
    ready: null,
    unavailable: 'KiCad is not available on this server.',
} as const

const KICAD_FILES: readonly KicadFile[] = [
    { name: `${PROJECT_NAME}.kicad_pcb`, type: 'application/x-kicad-pcb', createText: generateKicadPcb },
    { name: `${PROJECT_NAME}.kicad_sch`, type: 'application/x-kicad-schematic', createText: (keyboard) => generateKicadSch(keyboard) },
    { name: `${PROJECT_NAME}.kicad_pro`, type: 'application/json', createText: () => generateKicadPro(PROJECT_NAME) },
]

export const PcbPanel: FC<PcbPanelProps> = ({ keyboard }) => {
    const resultRef = useRef<HTMLDivElement>(null)
    const [options, setOptions] = useState<PcbOptionValues>(DEFAULT_PCB_OPTIONS)
    const [layers, setLayers] = useState(DEFAULT_LAYERS)
    const [hasSwitchModels, setHasSwitchModels] = useState(false)

    const switchModelsId = useId()
    const { status, result, activeArtifact, selectArtifact, render } = useKicadRender({ keyboard, options, projectName: PROJECT_NAME })

    const preview = buildPcbPreview(keyboard, options)
    const { matrix, physicalKeys } = preview.layout
    const hasKeys = physicalKeys.length > 0
    const isRendering = status === 'rendering'
    const statusMessage = STATUS_MESSAGE[status]

    const handleOptionsChange = (changes: Partial<PcbOptionValues>) => setOptions((previous) => ({ ...previous, ...changes }))

    const handleLayersChange = (changes: Partial<PcbLayers>) => setLayers((previous) => ({ ...previous, ...changes }))

    const handleSwitchModelsChange = (includeSwitchModels: boolean) => {
        setHasSwitchModels(includeSwitchModels)
        if (result && hasKeys) void render({ includeSwitchModels })
    }

    const handleDownload = ({ name, type, createText }: KicadFile) => {
        downloadBlob(new Blob([createText(keyboard, options)], { type }), name)
        toast.success('Downloaded', { description: name })
    }

    useEffect(() => {
        if (status === 'unavailable') resultRef.current?.scrollIntoView({ block: 'nearest' })
    }, [status])

    return (
        <div data-slot='pcb-panel' className='flex min-h-full flex-col'>
            <div className='flex flex-1 flex-col lg:flex-row'>
                {hasKeys ? (
                    <PcbDrawing preview={preview} switchMount={options.switchMount} diode={options.diode} layers={layers} />
                ) : (
                    <EmptyState title='No keys on the board' className='bg-sidebar' />
                )}
                <aside aria-label='PCB options' className='shrink-0 border-border bg-card max-lg:border-t lg:w-80 lg:border-s'>
                    <Section
                        title='Matrix'
                        contentClassName='gap-2 p-3.5'
                        end={<Badge className='me-3.5 self-center'>{matrix.source === 'labels' ? 'from labels' : 'inferred'}</Badge>}>
                        <p className={NOTE_CLASS_NAME}>
                            <DimensionText width={String(matrix.rows)} height={String(matrix.cols)} unit='matrix' />
                            {' · '}
                            <CountText value={physicalKeys.length} unit={` ${getKeyUnit(physicalKeys.length)}`} />
                        </p>
                        {matrix.warnings?.map((warning) => (
                            <p key={warning} className={NOTE_CLASS_NAME}>
                                {warning}
                            </p>
                        ))}
                    </Section>
                    <PcbOptions options={options} layers={layers} onOptionsChange={handleOptionsChange} onLayersChange={handleLayersChange} />
                    <Section title='KiCad render' contentClassName='gap-3 p-3.5'>
                        <SwitchField
                            id={switchModelsId}
                            label='Include switch models in 3D'
                            checked={hasSwitchModels}
                            disabled={isRendering}
                            onCheckedChange={handleSwitchModelsChange}
                        />
                        <div className='flex flex-col'>
                            <BusyButton
                                isBusy={isRendering}
                                busyLabel='Rendering'
                                icon={<Box aria-hidden='true' />}
                                disabled={!hasKeys}
                                onClick={() => void render({ includeSwitchModels: hasSwitchModels })}>
                                Render with KiCad
                            </BusyButton>
                            <div role='status' className={NOTE_CLASS_NAME}>
                                {statusMessage ? <p className='pt-1.5'>{statusMessage}</p> : null}
                            </div>
                        </div>
                    </Section>
                    <Section title='Download KiCad project' contentClassName='gap-2 p-3.5'>
                        {KICAD_FILES.map((kicadFile) => (
                            <Button key={kicadFile.name} size='sm' variant='outline' disabled={!hasKeys} onClick={() => handleDownload(kicadFile)}>
                                <Download aria-hidden='true' />
                                {kicadFile.name}
                            </Button>
                        ))}
                    </Section>
                </aside>
            </div>
            <div ref={resultRef}>
                {status === 'idle' ? null : (
                    <KicadRenderSection status={status} result={result} activeArtifact={activeArtifact} onArtifactChange={selectArtifact} />
                )}
            </div>
        </div>
    )
}
