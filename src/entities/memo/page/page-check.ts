import type { MemoPage } from '@entities/memo/page/page.schema'
import { isListed, type MemoPageMap } from '@entities/memo/page/page-tree'

const DAY_LENGTH = 10

/** Whether the day until which a memo was checked has passed. That day itself still counts. */
export const isCheckOver = ({ verification }: Pick<MemoPage, 'verification'>, today: string) =>
    verification?.until != null && today !== '' && verification.until.slice(0, DAY_LENGTH) < today

/** The memos that the user has to look at again, because they take care of them or have checked them. */
export const listOverdueChecks = (pages: MemoPageMap, userId: string | null, today: string) =>
    userId === null
        ? []
        : [...pages.values()].filter(
              (page) => isListed(page) && isCheckOver(page, today) && (page.ownerId === null ? page.verification?.by : page.ownerId) === userId,
          )
