import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { KeyLegends } from '@features/keyboard-studio/keyboard/key-legends'
import { makeKey } from '@tests/support/keyboard-studio/keyboard'

const renderLegends = (label: string) =>
    render(
        <svg>
            <KeyLegends kleKey={makeKey({ labels: [label] })} />
        </svg>,
    ).container

const readLines = (container: HTMLElement) => [...container.querySelectorAll('tspan')].map(({ textContent }) => textContent)

describe('KeyLegends', () => {
    test('decodes numeric character references', () => {
        expect(readLines(renderLegends('&#39;'))).toEqual(["'"])
    })

    test('removes tags before it decodes, so escaped tags stay as text', () => {
        expect(readLines(renderLegends('<i>A</i><br/>&lt;b&gt;'))).toEqual(['A', '<b>'])
    })

    test('draws nothing for a legend without text', () => {
        expect(readLines(renderLegends('<i></i>&nbsp;'))).toEqual([])
    })

    test('uses its own clip path on every key', () => {
        const { container } = render(
            <svg>
                <KeyLegends kleKey={makeKey({ labels: ['A'] })} />
                <KeyLegends kleKey={makeKey({ labels: ['B'] })} />
            </svg>,
        )
        const ids = [...container.querySelectorAll('clipPath')].map(({ id }) => id)

        expect(new Set(ids).size).toBe(2)
        expect([...container.querySelectorAll('g[clip-path]')].map((group) => group.getAttribute('clip-path'))).toEqual(
            ids.map((id) => `url(#${id})`),
        )
    })
})
