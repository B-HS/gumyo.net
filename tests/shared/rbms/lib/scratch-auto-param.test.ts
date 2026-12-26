import { expect, test } from 'bun:test'
import { createSearch } from '@shared/lib/search-params'
import { INCLUDE_SCRATCH_AUTO_PARAM } from '@shared/rbms/constants/scratch-auto'
import { readIncludeScratchAutoParam, writeIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'

test('값이 없거나 틀리면 켠 상태이고 false 일 때만 끈다', () => {
    const read = (value?: string | string[]) => readIncludeScratchAutoParam(value === undefined ? {} : { [INCLUDE_SCRATCH_AUTO_PARAM]: value })

    expect([read(), read('true'), read('garbage'), read(['false', 'true']), read('false')]).toEqual([true, true, true, false, false])
})

test('끄면 false 를 쓰고 켜면 주소에서 뺀다', () => {
    const write = (isIncluded: boolean) => createSearch({ [INCLUDE_SCRATCH_AUTO_PARAM]: writeIncludeScratchAutoParam(isIncluded) })

    expect([write(false), write(true)]).toEqual(['?include_scratch_auto=false', ''])
})
