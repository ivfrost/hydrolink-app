import { z } from 'zod'

import { AppError } from '@/types/api'
import apiFetch from '@/utils/apiFetch'
import { isKnownErrorCode } from '@/utils/isKnownErrorCode'

export const adminUserSchema = z.object({
	id: z.string(),
	username: z.string(),
	fullName: z.string(),
	email: z.string(),
})

export type AdminUser = z.infer<typeof adminUserSchema>

export const adminUsersQueryFn = async (): Promise<AdminUser[]> => {
	const data = await apiFetch<{ content: unknown[] }>('/users/?page=1&size=100')
	if (data.code != null) {
		throw new AppError(
			isKnownErrorCode(data.code) ? data.code : 'UNKNOWN_ERROR',
			data.message ?? '',
		)
	}
	return z.array(adminUserSchema).parse(data.details?.content ?? [])
}
