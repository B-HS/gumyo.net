import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { useReducedMotionConfig } from 'motion/react'
import type { FC } from 'react'
import { MOTION_PREFERENCE_STORAGE_KEY, setMotionPreference } from '@shared/trip/hooks/use-motion-preference'
import { AnimatedNumber } from '@shared/trip/ui/animated-number'
import { AnimatedProgress } from '@shared/trip/ui/animated-progress'
import { MotionProvider } from '@shared/trip/ui/motion-provider'

const originalIntersectionObserver = globalThis.IntersectionObserver
const originalEventTarget = globalThis.EventTarget
const observers = new Set<FakeIntersectionObserver>()

class FakeIntersectionObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly scrollMargin = ''
    readonly thresholds = []
    private readonly targets = new Set<Element>()

    constructor(private readonly callback: IntersectionObserverCallback) {
        observers.add(this)
    }

    observe(target: Element) {
        this.targets.add(target)
    }

    unobserve(target: Element) {
        this.targets.delete(target)
    }

    disconnect() {
        this.targets.clear()
    }

    takeRecords() {
        return []
    }

    enter() {
        const entries = [...this.targets].map((target) => {
            const rect = target.getBoundingClientRect()
            return {
                target,
                isIntersecting: true,
                intersectionRatio: 1,
                boundingClientRect: rect,
                intersectionRect: rect,
                rootBounds: null,
                time: 0,
            }
        })
        this.callback(entries, this)
    }
}

const enterView = () => act(() => observers.forEach((observer) => observer.enter()))

const getIndicatorTransform = () => {
    const indicator = screen.getByRole('progressbar').querySelector<HTMLElement>('[data-slot="progress-indicator"]')
    return indicator?.style.transform
}

const ReducedMotionProbe: FC = () => <output>{String(useReducedMotionConfig())}</output>

beforeEach(() => {
    globalThis.IntersectionObserver = FakeIntersectionObserver
    Reflect.set(globalThis, 'EventTarget', Object.getPrototypeOf(Node.prototype).constructor)
    window.localStorage.removeItem(MOTION_PREFERENCE_STORAGE_KEY)
})

afterEach(() => {
    cleanup()
    observers.clear()
    globalThis.IntersectionObserver = originalIntersectionObserver
    globalThis.EventTarget = originalEventTarget
    window.localStorage.removeItem(MOTION_PREFERENCE_STORAGE_KEY)
})

describe('AnimatedProgress', () => {
    test('보이기 전에는 비어 있고 보이면 목표 값까지 채운다. 읽는 값은 처음부터 목표 값이다', () => {
        render(<AnimatedProgress value={42.4} label='예매 진행률' />)
        const progress = screen.getByRole('progressbar', { name: '예매 진행률' })

        expect(getIndicatorTransform()).toBe('translateX(-100%)')
        expect(progress.getAttribute('aria-valuenow')).toBe('42')
        expect(progress.getAttribute('aria-valuetext')).toBe('42%')

        enterView()

        expect(getIndicatorTransform()).toBe('translateX(-58%)')
        expect(progress.getAttribute('aria-valuenow')).toBe('42')
    })

    test('범위를 벗어난 값은 0 과 100 사이로 맞춘다', () => {
        render(<AnimatedProgress value={140} label='예매 진행률' />)
        expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100')
    })
})

describe('움직임 줄이기', () => {
    test('막대와 숫자가 보이기를 기다리지 않고 바로 끝 값이다', () => {
        setMotionPreference('reduced')
        const { rerender } = render(<AnimatedProgress value={42} label='예매 진행률' />)
        expect(getIndicatorTransform()).toBe('translateX(-58%)')

        rerender(<AnimatedNumber value={1234} />)
        expect(screen.getByText('1,234')).toBeDefined()

        rerender(<AnimatedNumber value={5678} />)
        expect(screen.getByText('5,678')).toBeDefined()
    })

    test('앱의 설정만 따라 모든 움직임을 끄고 켠다', () => {
        render(
            <MotionProvider>
                <ReducedMotionProbe />
            </MotionProvider>,
        )
        expect(screen.getByRole('status').textContent).toBe('false')

        act(() => {
            setMotionPreference('reduced')
        })
        expect(screen.getByRole('status').textContent).toBe('true')
    })
})
