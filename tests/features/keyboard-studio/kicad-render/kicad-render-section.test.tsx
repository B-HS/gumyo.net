import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { RenderResult } from '@entities/keyboard-studio/pcb/render.schema'
import { KicadRenderSection } from '@features/keyboard-studio/kicad-render/kicad-render-section'
import { RENDER_ARTIFACT_NAMES, type RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'

const RENDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7'

const createResult = (failed: readonly RenderArtifactName[]): RenderResult => ({
    id: RENDER_ID,
    artifacts: RENDER_ARTIFACT_NAMES.map((name) => ({ name, ok: !failed.includes(name) })),
})

test('앞면만 실패하면 그 칸이 잠기고 뒷면 그림과 새 탭 링크가 보인다', () => {
    const handleArtifactChange = mock()
    render(
        <KicadRenderSection
            status='ready'
            result={createResult(['pcb-front.svg'])}
            activeArtifact='pcb-back.svg'
            onArtifactChange={handleArtifactChange}
        />,
    )

    const url = `/api/kicad/artifact/${RENDER_ID}/pcb-back.svg`
    expect(screen.getByText('Rendered locally with kicad-cli.')).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'PCB Front' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('img', { name: 'PCB Back' }).getAttribute('src')).toBe(url)
    expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe(url)

    fireEvent.click(screen.getByRole('radio', { name: 'Schematic' }))
    expect(handleArtifactChange.mock.calls).toEqual([['schematic.svg']])
})

test('모두 실패하면 만들지 못했다는 문구만 보이고 새 탭 링크가 없다', () => {
    render(
        <KicadRenderSection status='ready' result={createResult(RENDER_ARTIFACT_NAMES)} activeArtifact='pcb-front.svg' onArtifactChange={mock()} />,
    )

    expect(screen.getByText('PCB Front is unavailable.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Open' })).toBeNull()
})

test('3D 에는 새 탭 링크가 없다', async () => {
    render(<KicadRenderSection status='ready' result={createResult([])} activeArtifact='board.glb' onArtifactChange={mock()} />)

    expect(await screen.findByText('The 3D preview needs WebGL')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Open' })).toBeNull()
})

test('렌더하는 동안 이전 결과는 남고, 결과가 없으면 구역이 없다', () => {
    const { container, rerender } = render(
        <KicadRenderSection status='rendering' result={null} activeArtifact='pcb-front.svg' onArtifactChange={mock()} />,
    )
    expect(container.innerHTML).toBe('')

    rerender(<KicadRenderSection status='rendering' result={createResult([])} activeArtifact='pcb-front.svg' onArtifactChange={mock()} />)
    expect(screen.getByRole('img', { name: 'PCB Front' })).toBeTruthy()
})

test('KiCad 가 없으면 안내만 보인다', () => {
    render(<KicadRenderSection status='unavailable' result={createResult([])} activeArtifact='pcb-front.svg' onArtifactChange={mock()} />)

    expect(screen.getByText('KiCad is not available on this server')).toBeTruthy()
    expect(screen.queryByRole('radio')).toBeNull()
})
