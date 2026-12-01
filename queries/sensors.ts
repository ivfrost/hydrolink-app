import { z } from 'zod'

import { AppError } from '@/types/api'
import { Sensor, sensorSchema } from '@/types/sensor'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

export const sensorsQueryFn = async (areaKey: string): Promise<Sensor[]> => {
	const data = await apiFetch<Sensor[]>(
		`/devices/${encodeURIComponent(areaKey)}/sensors`,
	)
	if (data.code != null) {
		if (isKnownErrorCode(data.code)) {
			throw new AppError(data.code, data.message)
		}
		throw new AppError('UNKNOWN_ERROR', data.message)
	}
	return z.array(sensorSchema).parse(data.details ?? [])
}
