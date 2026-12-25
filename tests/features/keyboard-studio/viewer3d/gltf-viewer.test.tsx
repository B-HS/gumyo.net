import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three'
import { disposeObject } from '@features/keyboard-studio/viewer3d/dispose-object'
import { GltfViewer } from '@features/keyboard-studio/viewer3d/gltf-viewer'

test('WebGL 이 없으면 던지지 않고 안내를 보인다', () => {
    render(<GltfViewer url='/board.glb' label='3D' loadingLabel='Loading model' errorLabel='Failed to load model' retryLabel='Try again' />)

    expect(screen.getByText('The 3D preview needs WebGL')).toBeTruthy()
    expect(screen.queryByRole('status', { name: 'Loading model' })).toBeNull()
})

test('모델을 치우면 형상, 재질, 텍스처가 모두 해제된다', () => {
    const handleDispose = mock()
    const texture = new Texture()
    const materials = [new MeshStandardMaterial({ map: texture }), new MeshStandardMaterial()]
    const geometry = new BoxGeometry()
    for (const resource of [texture, geometry]) resource.addEventListener('dispose', () => handleDispose(resource))
    for (const material of materials) material.addEventListener('dispose', () => handleDispose(material))

    disposeObject(new Group().add(new Group().add(new Mesh(geometry, materials))))

    expect(new Set(handleDispose.mock.calls.flat())).toEqual(new Set([texture, geometry, ...materials]))
})
