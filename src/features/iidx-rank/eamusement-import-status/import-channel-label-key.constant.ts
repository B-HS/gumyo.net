import type { ImportChannel } from '@entities/iidx-rank/eamusement/eamusement.dto'

export const IMPORT_CHANNEL_LABEL_KEYS = {
    extension: 'eamusementChannelExtension',
    file: 'eamusementChannelFile',
} as const satisfies Record<ImportChannel, string>
