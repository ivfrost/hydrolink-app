import { z } from 'zod'

import { AppError } from '@/types/api'
import {
	DeviceOtaState,
	OtaPush,
	OtaRelease,
	OtaSku,
	deviceOtaStateSchema,
	otaPushSchema,
	otaReleaseSchema,
	otaSkuSchema,
} from '@/types/ota'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

const raise = (data: { code?: string | null; message?: string }) => {
	if (data.code != null) {
		if (isKnownErrorCode(data.code)) {
			throw new AppError(data.code, data.message ?? '')
		}
		throw new AppError('UNKNOWN_ERROR', data.message ?? '')
	}
}

export const skusQueryFn = async (): Promise<OtaSku[]> => {
	const data = await apiFetch<OtaSku[]>('/ota/skus')
	raise(data)
	return z.array(otaSkuSchema).parse(data.details ?? [])
}

export const releasesQueryFn = async (sku?: string): Promise<OtaRelease[]> => {
	const query = sku ? `?sku=${encodeURIComponent(sku)}` : ''
	const data = await apiFetch<OtaRelease[]>(`/ota/releases${query}`)
	raise(data)
	return z.array(otaReleaseSchema).parse(data.details ?? [])
}

export const pushesQueryFn = async (): Promise<OtaPush[]> => {
	const data = await apiFetch<{ content: OtaPush[] }>('/ota/pushes?size=20')
	raise(data)
	const details = data.details as { content?: OtaPush[] } | null
	return z.array(otaPushSchema).parse(details?.content ?? [])
}

export const pushDetailQueryFn = async (pushId: number): Promise<OtaPush> => {
	const data = await apiFetch<OtaPush>(`/ota/pushes/${pushId}`)
	raise(data)
	return otaPushSchema.parse(data.details)
}

export const deviceOtaStateQueryFn = async (
	deviceKey: string,
): Promise<DeviceOtaState> => {
	const data = await apiFetch<DeviceOtaState>(
		`/me/devices/${encodeURIComponent(deviceKey)}/ota`,
	)
	raise(data)
	return deviceOtaStateSchema.parse(data.details)
}
