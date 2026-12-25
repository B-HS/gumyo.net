export const RENDER_ARTIFACT_NAMES = ['pcb-front.svg', 'pcb-back.svg', 'schematic.svg', 'board.glb'] as const

export type RenderArtifactName = (typeof RENDER_ARTIFACT_NAMES)[number]

export const RENDER_ARTIFACT_CONTENT_TYPE = {
    'pcb-front.svg': 'image/svg+xml',
    'pcb-back.svg': 'image/svg+xml',
    'schematic.svg': 'image/svg+xml',
    'board.glb': 'model/gltf-binary',
} as const satisfies Record<RenderArtifactName, string>
