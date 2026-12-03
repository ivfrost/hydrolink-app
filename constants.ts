export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL
export const errorCodes = {
	// Auth / credentials
	BAD_CREDENTIALS: 'BAD_CREDENTIALS',
	NOT_AUTHENTICATED: 'NOT_AUTHENTICATED',
	ACCESS_DENIED: 'ACCESS_DENIED',

	// Users
	USERNAME_TAKEN: 'USERNAME_TAKEN',

	// Tokens (JWT + verification/recovery tokens)
	TOKEN_NOT_FOUND: 'TOKEN_NOT_FOUND',
	TOKEN_EXPIRED: 'TOKEN_EXPIRED',
	TOKEN_CREATION_FAILED: 'TOKEN_CREATION_FAILED',
	TOKEN_INVALID: 'TOKEN_INVALID',
	RECOVERY_TOKEN_NOT_FOUND: 'RECOVERY_TOKEN_NOT_FOUND',
	RECOVERY_TOKEN_MISMATCH: 'RECOVERY_TOKEN_MISMATCH',

	// Devices
	DEVICE_NOT_FOUND: 'DEVICE_NOT_FOUND',
	DEVICE_LINK_FAILED: 'DEVICE_LINK_FAILED',
	DEVICE_FETCH_FAILED: 'DEVICE_FETCH_FAILED',
	DUPLICATE_MAC_ADDRESS: 'DUPLICATE_MAC_ADDRESS',
	SCHEDULE_NOT_FOUND: 'SCHEDULE_NOT_FOUND',
	PINS_NOT_PERSISTED: 'PINS_NOT_PERSISTED',

	// Schedules
	NO_SCHEDULE_RESPONSE: 'NO_SCHEDULE_RESPONSE',

	// Validation
	VALIDATION_FAILED: 'VALIDATION_FAILED',
	JSON_PROCESSING_ERROR: 'JSON_PROCESSING_ERROR',
	JSON_MAPPING_ERROR: 'JSON_MAPPING_ERROR',

	// MQTT
	MQTT_ERROR: 'MQTT_ERROR',

	// STORAGE
	FILE_UPLOAD_FAILED: 'FILE_UPLOAD_FAILED',

	// OTA
	OTA_RELEASE_NOT_FOUND: 'OTA_RELEASE_NOT_FOUND',
	OTA_RELEASE_EXISTS: 'OTA_RELEASE_EXISTS',
	OTA_UNKNOWN_SKU: 'OTA_UNKNOWN_SKU',
	OTA_VERSION_MISMATCH: 'OTA_VERSION_MISMATCH',
	OTA_IMAGE_INVALID: 'OTA_IMAGE_INVALID',
	OTA_PUSH_NOT_FOUND: 'OTA_PUSH_NOT_FOUND',
	OTA_PUSH_TARGET_EMPTY: 'OTA_PUSH_TARGET_EMPTY',
	OTA_SKU_MISMATCH: 'OTA_SKU_MISMATCH',
	OTA_NOT_AVAILABLE: 'OTA_NOT_AVAILABLE',
	DEVICE_OFFLINE: 'DEVICE_OFFLINE',

	// Others
	NETWORK_ERROR: 'NETWORK_ERROR',
	UNKNOWN_ERROR: 'UNKNOWN_ERROR',
	IO_ERROR: 'IO_ERROR',
} as const

export type ErrorCode = (typeof errorCodes)[keyof typeof errorCodes]

export const tokenTypes = {
	AUTH_ACCESS_TOKEN: 'AUTH_ACCESS_TOKEN',
	AUTH_REFRESH_TOKEN: 'AUTH_REFRESH_TOKEN',
	AUTH_RECOVERY_CODE: 'AUTH_RECOVERY_CODE',
} as const

export type TokenType = (typeof tokenTypes)[keyof typeof tokenTypes]

export const tanstackKeys = {
	REGISTER: ['register'] as const,
	SIGN_IN: ['signin'] as const,
	PROFILE: ['profile'] as const,
	AREAS: ['areas'] as const,
	STATIONS: (areaKey: string) => ['stations', areaKey] as const,
	SENSORS: (areaKey: string) => ['sensors', areaKey] as const,
	SCHEDULES: ['schedules'] as const,
	VALID_EMAIL_USERNAME: ['validEmailUsername'] as const,
	AREA_LINK: ['linkArea'] as const,
	PROFILE_UPDATE: ['profileUpdate'] as const,
	AREA_UPDATE: ['areaUpdate'] as const,
	EMAIL_UPDATE: ['emailUpdate'] as const,
	PASSWORD_UPDATE: ['passwordUpdate'] as const,
	FILE_UPLOAD: ['fileUpload'] as const,
	AREA_IMAGE_UPLOAD: ['areaImageUpload'] as const,
	PROFILE_IMAGE_UPLOAD: ['profileImageUpload'] as const,
	OTA_SKUS: ['otaSkus'] as const,
	OTA_RELEASES: (sku?: string) => ['otaReleases', sku ?? 'all'] as const,
	OTA_PUSHES: ['otaPushes'] as const,
	OTA_PUSH: (pushId: number) => ['otaPush', pushId] as const,
	DEVICE_OTA: (deviceKey: string) => ['deviceOta', deviceKey] as const,
	ADMIN_USERS: ['adminUsers'] as const,
} as const

export type TanstackKey = (typeof tanstackKeys)[keyof typeof tanstackKeys]

export const MAX_LOGS_PER_AREA = 500
