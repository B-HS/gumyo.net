import { expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { createFlatGroup } from '@features/keyboard-studio/viewer3d/create-flat-group'

test('눕힌 판의 아래 줄은 카메라가 있는 앞쪽에 오고 좌우는 그대로다', () => {
    const { x, y, z } = createFlatGroup().localToWorld(new Vector3(10, 20, 0))

    expect([x, y, z].map(Math.round)).toEqual([10, 0, 20])
})
