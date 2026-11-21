import { z } from 'zod'

import { t } from '@/i18n'

export const userRolesSchema = z.enum(['ADMIN', 'USER'])
export const userSchema = z.object({
	id: z.string(),
	email: z
		.email({ message: t('validation.invalidEmail') })
		.min(5, { message: t('validation.invalidEmail') })
		.max(60, { message: t('validation.invalidEmail') }),
	username: z
		.string()
		.min(5, { message: t('validation.invalidUsername') })
		.max(20, { message: t('validation.invalidUsername') }),
	fullName: z
		.string()
		.min(6, { message: t('validation.invalidFullName') })
		.max(40, { message: t('validation.invalidFullName') }),
	imageUrl: z
		// Holds a signed presigned URL on reads (which can be long) or a stored
		// object key on writes. Accept either; don't validate it as a URL.
		.string()
		.max(2048, {
			message: t('validation.invalidImageUrl'),
		})
		.nullable()
		.optional(),

	phoneNumber: z
		.string()
		.nullable()
		.default(null)
		.transform((val) => val ?? ''),
	address: z
		.string()
		.nullable()
		.default(null)
		.transform((val) => val ?? ''),
	createdAt: z.string(),
	updatedAt: z.string(),
	roles: userRolesSchema.array(),
	settings: z
		.record(z.string(), z.any())
		.nullable()
		.default(null)
		.transform((val) => val ?? {}),
})

export type UserRole = z.infer<typeof userRolesSchema>
export type User = z.infer<typeof userSchema>

export const profileUpdateSchema = userSchema
	.omit({
		id: true,
		roles: true,
		createdAt: true,
		updatedAt: true,
		settings: true,
	})
	.extend({
		password: z
			.string()
			.min(8, { message: t('validation.invalidPassword') })
			.max(42, { message: t('validation.invalidPassword') })
			.optional(),
		currentPassword: z
			.string()
			.min(8, { message: t('validation.currentPasswordIncorrect') })
			.max(42, { message: t('validation.currentPasswordIncorrect') })
			.optional(),
	})
	.partial()

export type ProfileUpdatePayload = z.infer<typeof profileUpdateSchema>
