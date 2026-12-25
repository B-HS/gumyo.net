import { useState } from 'react'
import { toast } from 'sonner'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { generateKicadPcb } from '@entities/keyboard-studio/pcb/generate-kicad'
import { renderKicad } from '@entities/keyboard-studio/pcb/render.api'
import { KICAD_UNAVAILABLE_CODE, type RenderResult } from '@entities/keyboard-studio/pcb/render.schema'
import type { PcbOptions } from '@entities/keyboard-studio/pcb/types'
import { generateKicadPro, generateKicadSch } from '@entities/keyboard-studio/sch/generate-kicad-sch'
import { getErrorMessage, isApiError } from '@shared/api/api-error'
import type { RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'

type UseKicadRenderOptions = { keyboard: KleKeyboard; options: PcbOptions; projectName: string }

const MESSAGE_BY_CODE = { NETWORK: 'Could not reach the server. Check your connection and try again.' }

const describeFailure = (error: unknown) => {
    if (isApiError(error)) return getErrorMessage(error, MESSAGE_BY_CODE, `Server responded with ${error.status}`)
    return error instanceof Error ? error.message : 'Unexpected error'
}

export const useKicadRender = ({ keyboard, options, projectName }: UseKicadRenderOptions) => {
    const [phase, setPhase] = useState<'settled' | 'rendering' | 'unavailable'>('settled')
    const [result, setResult] = useState<RenderResult | null>(null)
    const [activeArtifact, setActiveArtifact] = useState<RenderArtifactName>('pcb-front.svg')

    const settledStatus = result ? 'ready' : 'idle'
    const status = phase === 'settled' ? settledStatus : phase

    const showResult = (nextResult: RenderResult) => {
        const firstReady = nextResult.artifacts.find(({ ok }) => ok)
        setResult(nextResult)
        if (firstReady) setActiveArtifact(firstReady.name)
        nextResult.artifacts
            .filter(({ ok }) => !ok)
            .forEach(({ name, error }) => toast.error(`Could not render ${name}`, { description: error ?? 'Export failed' }))
        if (firstReady) toast.success('KiCad render ready')
    }

    const render = async ({ includeSwitchModels }: { includeSwitchModels: boolean }) => {
        if (status === 'rendering') return
        setPhase('rendering')
        try {
            const nextResult = await renderKicad({
                pcb: generateKicadPcb(keyboard, options),
                sch: generateKicadSch(keyboard),
                pro: generateKicadPro(projectName),
                includeSwitchModels,
            })
            showResult(nextResult)
            setPhase('settled')
        } catch (error) {
            if (isApiError(error) && error.code === KICAD_UNAVAILABLE_CODE) {
                setResult(null)
                setPhase('unavailable')
                return
            }
            setPhase('settled')
            toast.error('KiCad render failed', { description: describeFailure(error) })
        }
    }

    return { status, result, activeArtifact, selectArtifact: setActiveArtifact, render } as const
}
