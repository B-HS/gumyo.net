import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { MeshViewer } from '@features/keyboard-studio/viewer3d/mesh-viewer'
import { createThreeScene } from '@features/keyboard-studio/viewer3d/three-scene'

test('WebGL 이 없으면 던지지 않고 안내를 보인다', () => {
    const { container } = render(<MeshViewer positions={new Float32Array(9)} normals={new Float32Array(9)} label='3D plate preview' />)

    expect(screen.getByText('The 3D preview needs WebGL')).toBeTruthy()
    expect(container.querySelector('canvas')).toBeNull()
})

test('장면을 만들지 못하면 null 을 돌려준다', () => {
    expect(createThreeScene(document.createElement('canvas'))).toBeNull()
})
