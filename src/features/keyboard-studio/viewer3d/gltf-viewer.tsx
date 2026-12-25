'use client'

import { type FC, useEffect, useRef, useState } from 'react'
import { Box3, type GridHelper, type Object3D, Sphere, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { disposeObject } from '@features/keyboard-studio/viewer3d/dispose-object'
import { isWebglAvailable } from '@features/keyboard-studio/viewer3d/is-webgl-available'
import {
    createSubtleGrid,
    createThreeScene,
    disposeGrid,
    fitCameraToBoundingSphere,
    GRID_SIZE_RATIO,
    type ThreeScene,
} from '@features/keyboard-studio/viewer3d/three-scene'
import { WebglNotice } from '@features/keyboard-studio/viewer3d/webgl-notice'
import { LoadError } from '@shared/ui/load-error'

export type GltfViewerProps = {
    url: string
    label: string
    loadingLabel: string
    errorLabel: string
    retryLabel: string
    className?: string
}

type GltfView = {
    scene: ThreeScene
    loaded: Object3D | null
    grid: GridHelper | null
}

type LoadResult = { url: string; attempt: number; isFailed: boolean }

const clearLoaded = (view: GltfView) => {
    if (view.loaded) {
        view.scene.scene.remove(view.loaded)
        disposeObject(view.loaded)
        view.loaded = null
    }
    if (view.grid) {
        view.scene.scene.remove(view.grid)
        disposeGrid(view.grid)
        view.grid = null
    }
}

const showModel = (view: GltfView, model: Object3D) => {
    clearLoaded(view)
    const box = new Box3().setFromObject(model)
    const size = box.getSize(new Vector3())
    const grid = createSubtleGrid(Math.max(size.x, size.z, 1) * GRID_SIZE_RATIO)
    grid.position.y = box.min.y
    view.scene.scene.add(model, grid)
    view.loaded = model
    view.grid = grid
    fitCameraToBoundingSphere(view.scene.camera, view.scene.controls, box.getBoundingSphere(new Sphere()))
    view.scene.invalidate()
}

export const GltfViewer: FC<GltfViewerProps> = ({ url, label, loadingLabel, errorLabel, retryLabel, className }) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const viewRef = useRef<GltfView | null>(null)
    const [isUnavailable, setIsUnavailable] = useState(() => !isWebglAvailable())
    const [attempt, setAttempt] = useState(0)
    const [result, setResult] = useState<LoadResult | null>(null)

    const isSettled = result?.url === url && result.attempt === attempt
    const isFailed = isSettled && result.isFailed

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const scene = createThreeScene(canvas)
        if (!scene) {
            setIsUnavailable(true)
            return
        }
        const view: GltfView = { scene, loaded: null, grid: null }
        viewRef.current = view
        return () => {
            clearLoaded(view)
            scene.dispose()
            viewRef.current = null
        }
    }, [])

    useEffect(() => {
        const view = viewRef.current
        if (!view) return
        let isCancelled = false
        new GLTFLoader().load(
            url,
            ({ scene: model }) => {
                if (isCancelled) {
                    disposeObject(model)
                    return
                }
                showModel(view, model)
                setResult({ url, attempt, isFailed: false })
            },
            undefined,
            () => {
                if (!isCancelled) setResult({ url, attempt, isFailed: true })
            },
        )
        return () => {
            isCancelled = true
            clearLoaded(view)
            view.scene.invalidate()
        }
    }, [url, attempt])

    if (isUnavailable) return <WebglNotice className={className} />

    return (
        <div ref={containerRef} data-slot='gltf-viewer' tabIndex={-1} className={cn('relative size-full', className)}>
            <canvas ref={canvasRef} role='img' aria-label={label} className={cn('block size-full', isFailed && 'invisible')} />
            {isSettled ? null : <Skeleton role='status' aria-label={loadingLabel} className='absolute inset-0 size-full' />}
            {isFailed ? (
                <div className='absolute inset-0 flex items-center justify-center'>
                    <LoadError
                        title={errorLabel}
                        retryLabel={retryLabel}
                        nextFocusRef={containerRef}
                        onRetry={() => setAttempt((previous) => previous + 1)}
                        className='w-full max-w-md'
                    />
                </div>
            ) : null}
        </div>
    )
}
