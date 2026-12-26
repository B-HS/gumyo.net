import { formatKstDateTime } from '@shared/lib/date'

/** Writes the time of a change of a folder for a sentence. The server sends whole milliseconds. */
export const formatFolderTime = (updatedAt: number) => formatKstDateTime(new Date(updatedAt).toISOString())
