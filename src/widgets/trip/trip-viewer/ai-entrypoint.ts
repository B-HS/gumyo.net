export type TripViewerMode = 'member' | 'public'

export const shouldRenderAiAssistant = (mode: TripViewerMode, isAiEnabled: boolean, tripId?: string): tripId is string =>
    mode === 'member' && isAiEnabled && Boolean(tripId)
