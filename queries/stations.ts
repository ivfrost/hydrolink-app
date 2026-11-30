import { z } from 'zod'

import { AppError } from '@/types/api'
import { stationMetaSchema, StationMeta } from '@/types/area'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

/** Station labels stored by the API, one row per station index. */
export const stationsQueryFn = async (
	areaKey: string,
): Promise<StationMeta[]> => {
	const data = await apiFetch<StationMeta[]>(
		`/devices/${encodeURIComponent(areaKey)}/stations`,
	)
	if (data.code != null) {
		if (isKnownErrorCode(data.code)) {
			throw new AppError(data.code, data.message)
		}
		throw new AppError('UNKNOWN_ERROR', data.message)
	}
	return z.array(stationMetaSchema).parse(data.details ?? [])
}
