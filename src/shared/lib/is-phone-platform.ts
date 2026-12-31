const PHONE_PATTERN = /iPhone|iPad/

/** An iPad says that it is a Mac, and only its screen tells that it can be touched. */
export const isPhonePlatform = () => PHONE_PATTERN.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
