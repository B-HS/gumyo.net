import { loadMessages } from '@scripts/memo/clipper/load-messages'
import { startClipperMenu } from '@features/memo/clipper/start-clipper-menu'

startClipperMenu(async () => {
    const { memo } = (await loadMessages()).messages
    return { selection: memo.clipper.saveSelection, article: memo.clipper.savePage }
})
