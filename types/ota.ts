import { z } from 'zod'

export const otaPushDeviceStateSchema = z.enum([
	'PENDING',
	'INSTALL_REQUESTED',
	'DOWNLOADING',
	'VERIFYING',
	'APPLIED',
	'FAILED',
	'SKIPPED',
	'SUPERSEDED',
])

export const otaPushDeviceSchema = z.object({
	deviceKey: z.string(),
	deviceId: z.number(),
	state: otaPushDeviceStateSchema,
	fromVersion: z.string().nullable().optional(),
	targetVersion: z.string(),
	reason: z.string().nullable().optional(),
	attempt: z.number(),
	lastDispatchedAt: z.string().nullable().optional(),
	completedAt: z.string().nullable().optional(),
	updatedAt: z.string().nullable().optional(),
})

export const otaPushSchema = z.object({
	id: z.number(),
	releaseId: z.number(),
	sku: z.string().nullable(),
	version: z.string().nullable(),
	targetType: z.enum(['SKU', 'USER']),
	targetUserId: z.string().nullable().optional(),
	force: z.boolean(),
	createdBy: z.string().nullable().optional(),
	createdAt: z.string(),
	total: z.number(),
	pending: z.number(),
	downloading: z.number(),
	applied: z.number(),
	failed: z.number(),
	skipped: z.number(),
	devices: z.array(otaPushDeviceSchema).nullable().optional(),
})

export const otaReleaseSchema = z.object({
	id: z.number(),
	sku: z.string(),
	version: z.string(),
	objectKey: z.string(),
	sha256: z.string(),
	sizeBytes: z.number(),
	forceInstall: z.boolean(),
	createdAt: z.string(),
})

export const deviceOtaStateSchema = z.object({
	deviceKey: z.string(),
	firmware: z.string(),
	autoUpdate: z.boolean(),
	current: otaPushDeviceSchema.nullable().optional(),
})

export const otaSkuSchema = z.object({
	code: z.string(),
	displayName: z.string(),
})

export type OtaPush = z.infer<typeof otaPushSchema>
export type OtaPushDevice = z.infer<typeof otaPushDeviceSchema>
export type OtaRelease = z.infer<typeof otaReleaseSchema>
export type OtaSku = z.infer<typeof otaSkuSchema>
export type DeviceOtaState = z.infer<typeof deviceOtaStateSchema>
