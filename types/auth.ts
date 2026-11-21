import { z } from 'zod'

import { t } from '@/i18n'

import { TokenType } from '@/constants'

import { ApiResponse } from './api'
import { User, userSchema } from './user'

// Register schemas and types
export const registerSchema = userSchema
	.omit({
		id: true,
		imageUrl: true,
		settings: true,
		address: true,
		phoneNumber: true,
		roles: true,
	})
	.extend({
		password: z
			.string()
			.min(8, { message: t('validation.invalidPassword') })
			.max(42, { message: t('validation.invalidPassword') })
			.regex(
				/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-+=~`[\];'/\\]).+$/,
				{
					message: t('validation.invalidPassword'),
				},
			),
	})
export type RegisterPayload = z.infer<typeof registerSchema>

// Sign-in schemas and types
export const signInSchema = registerSchema
	.pick({
		email: true,
	})
	.extend({
		// Password validation not needed for sign-in
		password: z.string(),
	})

export type SignInPayload = z.infer<typeof signInSchema>

// Auth response types
export interface TokenResponse {
	type: TokenType
	value: string
	expiryDate: string
	userId: number
}

export interface AuthResponse {
	userResponse: User
	tokens: TokenResponse[]
}

export type SignInResponse = ApiResponse<AuthResponse>
export type RegisterResponse = ApiResponse<AuthResponse>
export type RefreshResponse = ApiResponse<TokenResponse[]>

export const mqttCredentialSchema = z.object({
	userId: z.number(),
	mqttToken: z.string(),
})

export type MqttCredentials = z.infer<typeof mqttCredentialSchema>
export type MqttCredentialResponse = ApiResponse<MqttCredentials>
