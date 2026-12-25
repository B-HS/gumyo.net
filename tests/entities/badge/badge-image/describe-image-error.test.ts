import { describe, expect, test } from 'bun:test'
import { describeImageError } from '@entities/badge/badge-image/describe-image-error'
import { ApiError } from '@shared/api/api-error'

describe('describeImageError', () => {
    test.each([
        [new ApiError('VALIDATION_ERROR', 'Width is required'), 'This badge cannot be drawn', 'Width is required'],
        [new ApiError('VALIDATION_ERROR'), 'This badge cannot be drawn', 'Try again in a moment.'],
        [new ApiError('RATE_LIMITED'), 'Too many requests', 'Wait a minute and try again.'],
        [new ApiError('NETWORK'), 'Could not load the picture', 'Try again in a moment.'],
        [new Error('unexpected'), 'Could not load the picture', 'Try again in a moment.'],
    ])('%s', (error, title, description) => expect(describeImageError(error)).toEqual({ title, description }))
})
