import { expect, test } from 'bun:test'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'

const GLOBAL_STYLE_PATH = 'src/app/sites/iidx-rank/globals.css'
const COLOR_NAME = /--iidx-[\w-]+/g

test('램프는 색을 직접 적지 않고 전역 스타일에 있는 이름만 쓴다', async () => {
    const styles = await Bun.file(GLOBAL_STYLE_PATH).text()
    const backgrounds = Object.values(LAMP_STATIC_BACKGROUNDS)

    expect(backgrounds.filter((background) => !background.includes('var(--iidx-') || /#|rgb|oklch/.test(background))).toEqual([])
    expect(backgrounds.flatMap((background) => background.match(COLOR_NAME) ?? []).filter((name) => !styles.includes(`${name}:`))).toEqual([])
})
