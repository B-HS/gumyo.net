import { OPTIMIZED_IMAGE_MAX_PIXELS } from '@shared/constants/optimized-image'
import { getImageFileIssue, type ImageFileRule } from '@shared/lib/image-file'
import { shrinkImageFile } from '@shared/lib/shrink-image-file'

const PIXEL_BUDGETS = [1, 2, 4, 8, 16].map((divisor) => OPTIMIZED_IMAGE_MAX_PIXELS / divisor)

/**
 * Checks a chosen image and makes a photo that is too large small enough for the rule, so that nobody has to shrink a photo of their phone by hand.
 * `issue` is left when that is not possible, as for a GIF, which would stop moving.
 */
export const fitImageFile = async (file: File, rule: ImageFileRule) => {
    const issue = getImageFileIssue(file, rule)
    if (issue !== null && issue !== 'tooLarge') return { file, issue }

    let fitted = file
    for (const maxPixels of PIXEL_BUDGETS) {
        fitted = await shrinkImageFile(file, maxPixels)
        if (fitted.size <= rule.maxBytes) break
    }

    return { file: fitted, issue: getImageFileIssue(fitted, rule) }
}
