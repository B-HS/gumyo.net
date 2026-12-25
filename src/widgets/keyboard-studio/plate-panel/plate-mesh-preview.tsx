'use client'

import dynamic from 'next/dynamic'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { buildPlate } from '@entities/keyboard-studio/plate/generate'
import { plateToMesh } from '@entities/keyboard-studio/plate/to-mesh'
import type { PlateOptions } from '@entities/keyboard-studio/plate/types'
import { useDebounce } from '@shared/hooks/use-debounce'

export type PlateMeshPreviewProps = { keys: KleKey[]; options: PlateOptions }

const MESH_DEBOUNCE_MS = 300

const MeshViewer = dynamic(() => import('@features/keyboard-studio/viewer3d/mesh-viewer').then(({ MeshViewer }) => MeshViewer), {
    ssr: false,
    loading: () => <Skeleton className='absolute inset-0 rounded-none' />,
})

export const PlateMeshPreview: FC<PlateMeshPreviewProps> = ({ keys, options }) => {
    const settledKeys = useDebounce(keys, MESH_DEBOUNCE_MS)
    const settledOptions = useDebounce(options, MESH_DEBOUNCE_MS)
    const { positions, normals } = plateToMesh(buildPlate(settledKeys, settledOptions), settledOptions.thickness)

    return (
        <div data-slot='plate-mesh-preview' className='relative min-h-72 flex-1 overflow-hidden bg-sidebar'>
            <MeshViewer positions={positions} normals={normals} label='3D plate preview' className='absolute inset-0' />
        </div>
    )
}
