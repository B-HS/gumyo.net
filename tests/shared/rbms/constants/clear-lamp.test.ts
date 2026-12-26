import { expect, test } from 'bun:test'
import { ASSIST_GRADES, CLEAR_LAMPS, DISPLAY_LAMPS, displayLampRank, lampBackground, lampLabel } from '@shared/rbms/constants/clear-lamp'

const readCss = () => Bun.file(`${import.meta.dir}/../../../../src/app/sites/rbms/globals.css`).text()

test('LIGHT ASSIST 만 어시스트 등급마다 이름과 색이 다르다', () => {
    expect(ASSIST_GRADES.map((grade) => lampLabel('LightAssistEasy', grade))).toEqual([
        'LIGHT ASSIST',
        'ASSIST EASY',
        'ASSIST CLEAR',
        'ASSIST HARD',
        'ASSIST EXHARD',
    ])
    expect(new Set(ASSIST_GRADES.map((grade) => lampBackground('LightAssistEasy', grade))).size).toBe(ASSIST_GRADES.length)
    expect([lampLabel('AssistEasy', 4), lampLabel('Hard', 3)]).toEqual(['ASSIST', 'HARD'])
    expect(lampBackground('Hard', 3)).toBe(lampBackground('Hard'))
})

test('램프는 낮은 것부터 등급까지 순서가 있다', () => {
    expect(DISPLAY_LAMPS).toHaveLength(CLEAR_LAMPS.length + ASSIST_GRADES.length - 1)
    expect(displayLampRank('LightAssistEasy', 4)).toBe(displayLampRank('Easy') - 1)
    expect(displayLampRank('NoPlay')).toBe(0)
})

test('램프의 색이 모두 사이트의 CSS 에 있다', async () => {
    const css = await readCss()

    DISPLAY_LAMPS.forEach(({ lamp, assistGrade }) => {
        expect(css).toContain(`${lampBackground(lamp, assistGrade).slice('var('.length, -1)}: #`)
    })
})
