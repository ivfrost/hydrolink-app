import { AppError } from '@/types/api'
import { StationMeta, stationMetaSchema } from '@/types/area'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

export interface StationUpdatePayload {
	areaKey: string
	stationIdx: number
	name?: string | null
	description?: string | null
	imageUrl?: string | null
}

/** Save a station's labels through the API, not the command topic. */
export const stationUpdateMutationFn = async ({
	areaKey,
	stationIdx,
	...fields
}: StationUpdatePayload): Promise<StationMeta> => {
	const data = await apiFetch<StationMeta>(
		`/devices/${encodeURIComponent(areaKey)}/stations/${stationIdx}`,
		{
			method: 'PUT',
			body: JSON.stringify(fields),
		},
	)
	if (data.code != null) {
		if (isKnownErrorCode(data.code)) {
			throw new AppError(data.code, data.message)
		}
		throw new AppError('UNKNOWN_ERROR', data.message)
	}
	return stationMetaSchema.parse(data.details)
}
