import { expect, test } from 'bun:test'
import { GET } from '@app/sites/badge/api/fonts/route'

test('내장 글꼴의 이름과 굵기를 옛 앱의 모양으로 답한다', async () => {
    const response = GET()
    const weights = [100, 200, 300, 400, 500, 600, 700, 800]

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
        local: [
            { name: 'Inter', weights: [...weights, 900] },
            { name: 'Noto Sans KR', weights: [...weights, 900] },
            { name: 'JetBrains Mono', weights },
            { name: 'Pretendard', weights: [...weights, 900] },
        ],
        googleFontsSupported: true,
    })
})
