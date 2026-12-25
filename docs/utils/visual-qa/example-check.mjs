import { launchBrowser } from '../local-hub/browser'
import { createScene, readMatrix, SELECTORS } from './calendar/lib.mjs'
import { createRecorder, getBox, isNear, parseArguments, runChecks } from './lib.mjs'

const { names, pick } = readMatrix(parseArguments(process.argv.slice(2)))
const browser = await launchBrowser()
const recorder = createRecorder()
const scene = createScene({ browser, record: recorder.record })

const CHECKS = {
    gridFillsMain: async () => {
        for (const size of pick([380, 1280], ['dark'])) {
            await scene({ name: 'example-grid', ...size }, async ({ page, check, shoot }) => {
                const [grid, main] = [await getBox(page, SELECTORS.grid), await getBox(page, SELECTORS.main)]
                check('격자가 본문의 폭을 채운다', isNear(grid.width, main.width), `${grid.width} / ${main.width}`)
                await shoot()
            })
        }
    },
    touch: async () => {
        await scene({ name: 'example-touch', width: 380, coarse: true }, async ({ page, check }) => {
            check('손가락 입력을 흉내 낸다', await page.evaluate(() => matchMedia('(pointer: coarse)').matches))
        })
    },
}

await runChecks(CHECKS, { names, recorder })
await browser.close()
