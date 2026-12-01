import { z } from 'zod'

export const sensorSchema = z.object({
	id: z.number(),
	nodeId: z.number(),
	name: z.string().nullable().optional(),
	moistureMv: z.number().nullable().optional(),
	moisturePct: z.number().nullable().optional(),
	batteryMv: z.number().nullable().optional(),
	rssi: z.number().nullable().optional(),
	snr: z.number().nullable().optional(),
	flags: z.number().nullable().optional(),
	lastReadingAt: z.string().nullable().optional(),
})

export type Sensor = z.infer<typeof sensorSchema>
