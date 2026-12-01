import { AppError } from '@/types/api'
import { Sensor, sensorSchema } from '@/types/sensor'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

export interface SensorUpdatePayload {
	areaKey: string
	nodeId: number
	name?: string | null
}

export const sensorUpdateMutationFn = async ({
	areaKey,
	nodeId,
	name,
}: SensorUpdatePayload): Promise<Sensor> => {
	const data = await apiFetch<Sensor>(
		`/devices/${encodeURIComponent(areaKey)}/sensors/${nodeId}`,
		{ method: 'PUT', body: JSON.stringify({ name }) },
	)
	if (data.code != null) {
		if (isKnownErrorCode(data.code)) {
			throw new AppError(data.code, data.message)
		}
		throw new AppError('UNKNOWN_ERROR', data.message)
	}
	return sensorSchema.parse(data.details)
}
