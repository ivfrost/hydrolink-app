import { AppError } from '@/types/api'
import {
	DeviceOtaState,
	OtaPush,
	deviceOtaStateSchema,
	otaPushSchema,
} from '@/types/ota'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

const raise = (data: { code?: string | null; message?: string }) => {
	if (data.code != null) {
		throw new AppError(
			isKnownErrorCode(data.code) ? data.code : 'UNKNOWN_ERROR',
			data.message ?? '',
		)
	}
}

export const createPushFn = async (body: {
	releaseId: number
	targetType: 'SKU' | 'USER'
	userId?: string
	force: boolean
}): Promise<OtaPush> => {
	const data = await apiFetch<OtaPush>('/ota/pushes', {
		method: 'POST',
		body: JSON.stringify(body),
	})
	raise(data)
	return otaPushSchema.parse(data.details)
}

export const installOtaFn = async (deviceKey: string): Promise<DeviceOtaState> => {
	const data = await apiFetch<DeviceOtaState>(
		`/me/devices/${encodeURIComponent(deviceKey)}/ota/install`,
		{ method: 'POST' },
	)
	raise(data)
	return deviceOtaStateSchema.parse(data.details)
}

export const setOtaAutoUpdateFn = async (body: {
	deviceKey: string
	autoUpdate: boolean
}): Promise<DeviceOtaState> => {
	const data = await apiFetch<DeviceOtaState>(
		`/me/devices/${encodeURIComponent(body.deviceKey)}/ota/settings`,
		{ method: 'PATCH', body: JSON.stringify({ autoUpdate: body.autoUpdate }) },
	)
	raise(data)
	return deviceOtaStateSchema.parse(data.details)
}
