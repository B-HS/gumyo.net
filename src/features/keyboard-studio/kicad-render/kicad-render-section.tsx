'use client'

import { ExternalLink } from 'lucide-react'
import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { MediaImage } from '@sharpening/core/components/media-image'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { createArtifactUrl } from '@entities/keyboard-studio/pcb/render.api'
import type { RenderResult } from '@entities/keyboard-studio/pcb/render.schema'
import { RenderFailure } from '@features/keyboard-studio/kicad-render/render-failure'
import { RENDER_ARTIFACT_NAMES, type RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type KicadRenderSectionProps = {
    status: 'rendering' | 'ready' | 'unavailable'
    result: RenderResult | null
    activeArtifact: RenderArtifactName
    onArtifactChange: (name: RenderArtifactName) => void
}

const SECTION_TITLE = 'KiCad render'
const SECTION_CLASS = 'border-t border-b-0'
const MODEL_ARTIFACT = 'board.glb'
const MODEL_LOADING_LABEL = 'Loading model'

const ARTIFACT_LABEL = {
    'pcb-front.svg': 'PCB Front',
    'pcb-back.svg': 'PCB Back',
    'schematic.svg': 'Schematic',
    'board.glb': '3D',
} as const satisfies Record<RenderArtifactName, string>

const GltfViewer = dynamic(() => import('@features/keyboard-studio/viewer3d/gltf-viewer').then((module) => module.GltfViewer), {
    ssr: false,
    loading: () => <Skeleton role='status' aria-label={MODEL_LOADING_LABEL} className='size-full' />,
})

export const KicadRenderSection: FC<KicadRenderSectionProps> = ({ status, result, activeArtifact, onArtifactChange }) => {
    if (status === 'unavailable')
        return (
            <Section title={SECTION_TITLE} className={SECTION_CLASS}>
                <EmptyState
                    size='section'
                    title='KiCad is not available on this server'
                    description='Download the KiCad project above and open it on a computer with KiCad installed.'
                />
            </Section>
        )

    if (!result) return null

    const isReady = (name: RenderArtifactName) => result.artifacts.some((artifact) => artifact.name === name && artifact.ok)
    const isActiveReady = isReady(activeArtifact)
    const isModel = activeArtifact === MODEL_ARTIFACT
    const label = ARTIFACT_LABEL[activeArtifact]
    const url = createArtifactUrl(result.id, activeArtifact)

    const renderArtifact = () => {
        if (!isActiveReady) return <RenderFailure label={label} />
        if (isModel)
            return (
                <GltfViewer
                    url={url}
                    label='3D board preview'
                    loadingLabel={MODEL_LOADING_LABEL}
                    errorLabel='Failed to load model'
                    retryLabel='Try again'
                />
            )
        return (
            <MediaImage
                src={url}
                alt={label}
                labels={{ failureMessage: 'Could not load the render' }}
                containerClassName='size-full [&:not([role=img])]:bg-transparent'
                className='size-full object-contain'
            />
        )
    }

    return (
        <Section
            title={SECTION_TITLE}
            description='Rendered locally with kicad-cli.'
            className={SECTION_CLASS}
            end={
                <>
                    <SegmentedControl
                        variant='flush'
                        aria-label='KiCad output'
                        options={RENDER_ARTIFACT_NAMES.map((name) => ({ value: name, label: ARTIFACT_LABEL[name], isDisabled: !isReady(name) }))}
                        value={activeArtifact}
                        onChange={onArtifactChange}
                    />
                    {isActiveReady && !isModel ? (
                        <BarButton
                            label='Open'
                            icon={<ExternalLink />}
                            isCollapsible
                            href={url}
                            target='_blank'
                            rel='noopener noreferrer'
                            linkComponent='a'
                        />
                    ) : null}
                </>
            }>
            <div data-palette='neutral' data-theme='dark' className={cn('h-128 bg-sidebar text-foreground', !isModel && 'p-4')}>
                {renderArtifact()}
            </div>
        </Section>
    )
}
