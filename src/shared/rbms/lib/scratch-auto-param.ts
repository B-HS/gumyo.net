import { readFirstParam } from '@shared/lib/search-params'
import { DEFAULT_INCLUDE_SCRATCH_AUTO, INCLUDE_SCRATCH_AUTO_PARAM } from '@shared/rbms/constants/scratch-auto'

const VALUE_BY_PARAM = new Map([
    ['true', true],
    ['false', false],
])

export const readIncludeScratchAutoParam = (params: Record<string, string | string[] | undefined>) =>
    VALUE_BY_PARAM.get(readFirstParam(params[INCLUDE_SCRATCH_AUTO_PARAM]) ?? '') ?? DEFAULT_INCLUDE_SCRATCH_AUTO

/** Writes the value for the address. The default leaves the address without it. */
export const writeIncludeScratchAutoParam = (isIncluded: boolean) => (isIncluded === DEFAULT_INCLUDE_SCRATCH_AUTO ? null : String(isIncluded))
