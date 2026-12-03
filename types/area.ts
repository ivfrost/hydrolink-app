import { z } from 'zod'

import { MqttAction, MqttCause } from './mqtt'

export const areaDbDataSchema = z.object({
	id: z.number(),
	key: z.string(),
	friendlyName: z.string(),
	locationLabel: z.string(),
	locationCoordinates: z.string(),
	description: z.string(),
	// Reads return a fresh presigned URL; writes store an object key. Accept both.
	imageUrl: z.string().max(2048).nullable().optional(),
	firmware: z.string(),
	sku: z.string(),
	ip: z.string(),
	createdAt: z.coerce.date().transform((date) => date.toISOString()),
	updatedAt: z.coerce.date().transform((date) => date.toISOString()),
	linkedAt: z.coerce.date().transform((date) => date.toISOString()),
	lastSeen: z.coerce.date().transform((date) => date.toISOString()),
	userId: z.string(),
	displayOrder: z.number(),
})

export type AreaDbData = z.infer<typeof areaDbDataSchema>

export const manualOverrideSchema = z.object({
	active: z.boolean(),
	start: z.number(),
	end: z.number(),
})

export type ManualOverride = z.infer<typeof manualOverrideSchema>

/** Fixed by the SKU; never configured from the app. */
export const stationRoleSchema = z
	.enum(['relay', 'sensor', 'unknown'])
	.catch('unknown')

export const stationSchema = z.object({
	id: z.number(),
	role: stationRoleSchema,
	type: z
		.enum([
			'Solenoid',
			'FertilizerPump',
			'CaudalSensor',
			'HumiditySensor',
			'Unknown',
		])
		// Fall back to Unknown if the ESP ever reports a type the app does not
		// know yet, instead of rejecting the whole status payload.
		.catch('Unknown'),
	name: z.string().nullable().optional(),
	description: z.string().nullable().optional(),
	// The ESP echoes whatever the app sent (key) or a URL; accept both.
	imageUrl: z.string().max(2048).nullable().optional(),
	status: z.object({
		state: z.enum(['Running', 'Idle', 'Unknown']),
		cause: z.enum(['Manual', 'Sensor', 'Schedule', 'Done', 'None']),
		manualOverride: manualOverrideSchema.optional(),
	}),

	// Current schedule is at idx 1, past at 0 and future at 2. The ESP status
	// payload does not carry per-station schedules, so default to an empty list
	// rather than rejecting an otherwise valid station snapshot.
	schedules: z
		.array(
			z.object({
				start: z.coerce.string(),
				end: z.coerce.string(),
				active: z.boolean(),
				ok: z.boolean(),
			}),
		)
		.default([]),
})

export type StationStatus = z.infer<typeof stationSchema.shape.status>
export type StationSchedule = z.infer<
	typeof stationSchema.shape.schedules
>[number]
export type StationType = z.infer<typeof stationSchema.shape.type>
export type StationRole = z.infer<typeof stationRoleSchema>
export type Station = z.infer<typeof stationSchema>
export const stationArrSchema = z.array(stationSchema)

// MQTT area data structure
export interface AreaMqttData {
	key: string
	/** Hardware model reported by the firmware, e.g. "SKU_A". */
	sku?: string
	// stations are keyed by station ID
	stations: Record<number, Station>
	lastUpdated: string
	online?: boolean
	/** Set when the ESP starts an OTA firmware update. */
	updating?: boolean
	/** Running firmware version reported in the status snapshot. */
	firmware?: string
	/** OTA state reported by the device. */
	ota?: {
		state:
			| 'idle'
			| 'available'
			| 'downloading'
			| 'verifying'
			| 'applied'
			| 'failed'
		pct?: number
		from?: string
		to?: string
		reason?: string
	}
	/** Random per boot. Changes when the device restarts. */
	boot?: number
	/** Snapshot counter within one boot. */
	seq?: number
}

/** Station labels stored by the API, keyed by station index. */
export const stationMetaSchema = z.object({
	id: z.number(),
	stationIdx: z.number(),
	name: z.string().nullable().optional(),
	description: z.string().nullable().optional(),
	imageUrl: z.string().max(2048).nullable().optional(),
})

export type StationMeta = z.infer<typeof stationMetaSchema>

// Combined area data structure for editing
export const areaUpdatePayloadSchema = z.object({
	// API side fields
	key: z.string(),
	friendlyName: z.string().optional(),
	locationLabel: z.string().optional(),
	locationCoordinates: z.string().optional(),
	description: z.string().optional(),
	// The upload response returns an object key, so this is not necessarily a URL.
	imageUrl: z.string().max(2048).optional(),
})

export type AreaUpdatePayload = z.infer<typeof areaUpdatePayloadSchema>

export interface StationAction {
	action: MqttAction
	cause: MqttCause
	durationMs: number
}

export interface PendingStationAction extends StationAction {
	previousState: StationStatus['state']
}
