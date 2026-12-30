import { describe, expect, test } from 'bun:test'
import { BOARD_COMMENT_MAX_LENGTH, BOARD_POST_TITLE_MAX_LENGTH } from '@entities/iidx-rank/board/board.dto'
import { MAX_MEMO_LENGTH } from '@entities/iidx-rank/checker/checker.dto'
import { FILE_UPLOAD_RULES } from '@entities/iidx-rank/file/file.dto'
import { PROFILE_BIO_MAX_LENGTH as IIDX_BIO_MAX_LENGTH, PROFILE_NAME_MAX_LENGTH } from '@entities/iidx-rank/profile/profile.dto'
import { AI_FORM_LIMIT } from '@entities/rbms/ai/ai.schema'
import { FOLDER_LIMIT } from '@entities/rbms/folder/folder.schema'
import { SITE_LINK_ICONS } from '@entities/site-settings/site-link.schema'
import { MAX_ATTACHMENT_BYTES } from '@features/mail/attachment/attachment'
import { IMPORT_MAX_BODY_BYTES, IMPORT_MAX_CHARTS, IMPORT_TITLE_MAX_LENGTH } from '@shared/iidx-rank/constants/eamusement'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@shared/trip/constants/auth'
import {
    COMMENT_BODY_MAX_LENGTH,
    POST_TITLE_MAX_LENGTH,
    PROFILE_BIO_MAX_LENGTH,
    RATING_MAX,
    RATING_MIN,
    REPORT_MEMO_MAX_LENGTH,
    REPORT_REASONS,
} from '@shared/trip/constants/community'
import { API_TOKEN_LABEL_MAX_LENGTH } from '@shared/trip/constants/developer-api'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { UPLOAD_RULE } from '@shared/trip/constants/upload'
import limits from '@tests/fixtures/hub/limits.json'

const KNOWN_LIMITS = {
    blog: { linkIcons: [...SITE_LINK_ICONS] },
    iidx: {
        avatarBytes: FILE_UPLOAD_RULES.avatar.maxBytes,
        boardImageBytes: FILE_UPLOAD_RULES.board.maxBytes,
        commentLength: BOARD_COMMENT_MAX_LENGTH,
        importBytes: IMPORT_MAX_BODY_BYTES,
        importCharts: IMPORT_MAX_CHARTS,
        importTitleLength: IMPORT_TITLE_MAX_LENGTH,
        memoLength: MAX_MEMO_LENGTH,
        postTitleLength: BOARD_POST_TITLE_MAX_LENGTH,
        profileBioLength: IIDX_BIO_MAX_LENGTH,
        profileNameLength: PROFILE_NAME_MAX_LENGTH,
    },
    mail: { attachmentBytes: MAX_ATTACHMENT_BYTES },
    rbms: {
        aiKeyLength: [AI_FORM_LIMIT.API_KEY_MIN_LENGTH, AI_FORM_LIMIT.API_KEY_MAX_LENGTH],
        aiModelLength: AI_FORM_LIMIT.MODEL_MAX_LENGTH,
        folderDescriptionLength: FOLDER_LIMIT.DESCRIPTION_MAX,
        folderNameLength: FOLDER_LIMIT.NAME_MAX,
        folderNoteLength: FOLDER_LIMIT.NOTE_MAX,
    },
    trip: {
        commentLength: COMMENT_BODY_MAX_LENGTH,
        pictureBytes: UPLOAD_RULE.maxBytes,
        picturePixels: UPLOAD_RULE.maxPixels,
        postRating: [RATING_MIN, RATING_MAX],
        postTitleLength: POST_TITLE_MAX_LENGTH,
        privacyVersion: PRIVACY_VERSION,
        profileBioLength: PROFILE_BIO_MAX_LENGTH,
        reportMemoLength: REPORT_MEMO_MAX_LENGTH,
        reportReasons: [...REPORT_REASONS],
        termsVersion: TERMS_VERSION,
        tokenLabelLength: API_TOKEN_LABEL_MAX_LENGTH,
        usernameLength: [USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH],
    },
}

describe('the limits that the hub has', () => {
    test('are the ones that the sites know', () => {
        expect(limits).toEqual(KNOWN_LIMITS)
    })
})
