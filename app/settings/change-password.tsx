import { useEffect, useState } from 'react'
import { View } from 'react-native'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { ChangePasswordIllustration } from '@/components/illustrations'
import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import { CredentialChangeHeader } from '@/components/profile/CredentialChangeHeader'
import { EditableProfileInfoCard } from '@/components/profile/EditableProfileInfoCard'
import Button from '@/components/ui/Button'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { profileUpdateFn } from '@/mutations/profile'
import { profileQueryFn } from '@/queries/profile'
import { AppError } from '@/types/api'
import { ProfileUpdatePayload, profileUpdateSchema, User } from '@/types/user'
import { showToast, hideToasts } from '@/utils/toast'

type ErrorState = {
	password?: string
	currentPassword?: string
}

export default function ChangePasswordScreen() {
	const { colors } = useMaterialTheme()
	const router = useRouter()
	const queryClient = useQueryClient()

	const [inputState, setInputState] = useState<Partial<ProfileUpdatePayload>>({
		password: '',
		currentPassword: '',
	})
	const [errorState, setErrorState] = useState<ErrorState>({})

	// Warm the profile cache so the settings screen stays in sync after saving.
	useQuery({
		queryKey: tanstackKeys.PROFILE,
		queryFn: profileQueryFn,
	})

	// Mutation for updating the user's password
	const { mutate, isPending: isProfileUpdating } = useMutation({
		mutationFn: profileUpdateFn,
		mutationKey: tanstackKeys.PASSWORD_UPDATE,
		onError: (error: AppError) => {
			// If the error was caused by invalid credentials, insert error message
			if (error.code === 'BAD_CREDENTIALS') {
				setErrorState((prev) => ({
					...prev,
					currentPassword: t('credentials.currentPasswordIncorrect'),
				}))
				return
			}

			// Never surface the server's password-policy detail for a rejected
			// new password; just mark the field as invalid.
			if (error.code === 'VALIDATION_FAILED') {
				setErrorState((prev) => ({
					...prev,
					password: t('credentials.passwordNotValid'),
				}))
				return
			}

			// Otherwise, show a toast with the error message
			showToast({
				title:
					error.code === 'UNKNOWN_ERROR'
						? t('credentials.unknownError')
						: error.message,
				preset: 'error',
			})
		},
		onSuccess: async (updatedUser: User) => {
			showToast({
				title: t('credentials.passwordUpdated'),
				preset: 'done',
			})
			// Instantly overwrite the local query data cache with the updated user
			queryClient.setQueryData(tanstackKeys.PROFILE, updatedUser)
			router.back()
		},
	})

	// Handler for input value changes
	const handleInputChange = (field: string, value: string) => {
		setInputState((prev) => ({ ...prev, [field]: value }))
		setErrorState((prev) => ({ ...prev, [field]: '' }))
	}

	// Handlers for save and discard actions
	const handleSave = () => {
		hideToasts()
		setErrorState({})

		const payload = {
			password: inputState.password,
			currentPassword: inputState.currentPassword,
		}

		const result = profileUpdateSchema.safeParse(payload)
		if (!result.success) {
			const formattedErrors: ErrorState = {}
			result.error.issues.forEach((issue) => {
				const field = issue.path[0] as keyof ErrorState
				if (field && !formattedErrors[field]) {
					formattedErrors[field] = issue.message
				}
			})
			setErrorState(formattedErrors)
			return
		}

		// Check if the new password is the same as the current one
		const isPasswordSameAsCurrent =
			inputState.password === inputState.currentPassword
		if (isPasswordSameAsCurrent) {
			setErrorState((prev) => ({
				...prev,
				password: t('credentials.samePassword'),
			}))
			return
		}

		mutate(payload)
	}

	// Effect to show error when passwords are the same
	useEffect(() => {
		if (!inputState.password || !inputState.currentPassword) return

		if (inputState.password === inputState.currentPassword) {
			setErrorState((prev) => ({
				...prev,
				password: t('credentials.samePassword'),
			}))
		} else {
			setErrorState((prev) => ({ ...prev, password: '' }))
		}
	}, [inputState.password, inputState.currentPassword])

	return (
		<KeyboardAwareScrollView>
			<View className="items-center justify-center">
				<ChangePasswordIllustration height={160} color={colors.primary} />
			</View>
			<CredentialChangeHeader
				title={t('credentials.changePasswordTitle')}
				description={t('credentials.changePasswordDescription')}
			/>
			<View>
				<SectionTitle text={t('credentials.passwordDetails')} />
				<EditableProfileInfoCard
					password={inputState.password}
					currentPassword={inputState.currentPassword}
					onInfoChange={handleInputChange}
					isCredentialChanging={true}
					errorState={errorState}
				/>
				<Button
					label={t('common.save')}
					modifier={['full']}
					loading={isProfileUpdating}
					disabled={
						!inputState.password ||
						!inputState.currentPassword ||
						!!errorState.password ||
						inputState.password === inputState.currentPassword
					}
					onPress={handleSave}
					extraStyles={{ marginTop: 16 }}
				/>
			</View>
		</KeyboardAwareScrollView>
	)
}
