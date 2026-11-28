import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { AuthError, updatePassword } from 'aws-amplify/auth'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { ChangePasswordIllustration } from '@/components/illustrations'
import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import { CredentialChangeHeader } from '@/components/profile/CredentialChangeHeader'
import Button from '@/components/ui/Button'
import HydroHint from '@/components/ui/HintContainer'
import Input from '@/components/ui/Input'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { ProfileUpdatePayload, profileUpdateSchema } from '@/types/user'
import { showToast, hideToasts } from '@/utils/toast'

type ErrorState = {
	password?: string
	currentPassword?: string
}

export default function ChangePasswordScreen() {
	const { colors, semantic } = useMaterialTheme()
	const router = useRouter()

	const [inputState, setInputState] = useState<Partial<ProfileUpdatePayload>>({
		password: '',
		currentPassword: '',
	})
	const [errorState, setErrorState] = useState<ErrorState>({})

	// Cognito validates the current password and applies the new one. The
	// backend PATCH ignores password fields, so this call is the write path.
	const { mutate, isPending: isProfileUpdating } = useMutation({
		mutationFn: ({
			password,
			currentPassword,
		}: Partial<ProfileUpdatePayload>) =>
			updatePassword({
				oldPassword: currentPassword ?? '',
				newPassword: password ?? '',
			}),
		mutationKey: tanstackKeys.PASSWORD_UPDATE,
		onError: (error: AuthError) => {
			if (
				error.name === 'NotAuthorizedException' ||
				error.name === 'LimitExceededException'
			) {
				setErrorState((prev) => ({
					...prev,
					currentPassword: t('credentials.currentPasswordIncorrect'),
				}))
				return
			}

			// Never surface the policy detail for a rejected new password.
			if (error.name === 'InvalidPasswordException') {
				setErrorState((prev) => ({
					...prev,
					password: t('credentials.passwordNotValid'),
				}))
				return
			}

			showToast({
				title: error.message || t('credentials.unknownError'),
				preset: 'error',
			})
		},
		onSuccess: () => {
			showToast({
				title: t('credentials.passwordUpdated'),
				preset: 'done',
			})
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
				<View className="gap-4">
					<View>
						<Input
							label={t('credentials.newPassword')}
							value={inputState.password}
							onChangeText={(value) => handleInputChange('password', value)}
							secureTextEntry
							autoCapitalize="none"
							autoComplete="new-password"
							textContentType="newPassword"
							labelBackground={colors.surface}
						/>
						{errorState.password && (
							<Text className="mt-1 text-body-medium" style={{ color: semantic.fault }}>
								{errorState.password}
							</Text>
						)}
					</View>
					<View>
						<Input
							label={t('common.currentPasswordRequired')}
							value={inputState.currentPassword}
							onChangeText={(value) =>
								handleInputChange('currentPassword', value)
							}
							secureTextEntry
							autoCapitalize="none"
							autoComplete="current-password"
							textContentType="password"
							labelBackground={colors.surface}
						/>
						{errorState.currentPassword && (
							<Text className="mt-1 text-body-medium" style={{ color: semantic.fault }}>
								{errorState.currentPassword}
							</Text>
						)}
					</View>
				</View>
				<View className="mt-3">
					<HydroHint text={t('credentials.passwordRequirements')} />
				</View>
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
