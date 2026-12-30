import { expect, test } from 'bun:test'
import { readGraph } from '@features/memo/graph/read-graph'

test('줄마다 곡선, 곡면, 밀 수 있는 값을 읽는다', () => {
    const graph = readGraph('a = 2\ny = a * x^2\n# 설명\nz = sin(x) * y\nx + 1')
    expect(graph.constants).toEqual([{ name: 'a', value: 2 }])
    expect(graph.curves.map(({ expression }) => expression)).toEqual(['a * x^2', 'x + 1'])
    expect(graph.surfaces.map(({ expression }) => expression)).toEqual(['sin(x) * y'])
    expect(graph.mistakes).toEqual([])
})

test('그릴 수 없는 식을 따로 둔다', () => {
    expect(readGraph('y = x +\ny = x').mistakes).toEqual(['y = x +'])
})
