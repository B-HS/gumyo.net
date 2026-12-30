import { type BodyColor, readBodyColor } from '@entities/memo/body/body-style'
import { readStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const STORAGE_KEY = 'memo-marker-color'
const FIRST_COLOR: BodyColor = 'yellow'

/** The color that the button of the marker takes: the one that was chosen last on this device. */
export const readMarkerColor = () => readBodyColor(readStoredValue(STORAGE_KEY)) ?? FIRST_COLOR

export const keepMarkerColor = (color: BodyColor) => void writeStoredValue(STORAGE_KEY, color)
