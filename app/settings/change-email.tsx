import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useDebounce } from 'use-debounce'

import { ChangeEmailIllustration } from '@/components/illustrations'
import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import { CredentialChangeHeader } from '@/components/profile/CredentialChangeHeader'
import { EditableProfileInfoCard } from '@/components/profile/EditableProfileInfoCard'
import Button from '@/components/ui/Button'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { profileUpdateFn } from '@/mutations/profile'
import { checkAvailabilityFn } from '@/queries/auth'
import { profileQueryFn } from '@/queries/profile'
import { AppError } from '@/types/api'
import {
	ProfileUpdatePayload,
	profileUpdateSchema,
	User,
	userSchema,
} from '@/types/user'
import { isValidEmailFormat } from '@/utils/isValidEmailFormat'
import { showToast, hideToasts } from '@/utils/toast'

type ErrorState = {
	email?: string
	currentPassword?: string
}

export default function ChangeEmailScreen() {
	const { colors } = useMaterialTheme()
	const router = useRouter()
	const queryClient = useQueryClient()
	const [errorState, setErrorState] = useState<ErrorState>({})
	const [inputState, setInputState] = useState<Partial<ProfileUpdatePayload>>({
		email: '',
		currentPassword: '',
	})
	const [debouncedEmail] = useDebounce(inputState.email ?? '', 400)

	// Query for fetching user's profile data to preserve unchanged fields on save
	const {
		data: profile,
		isPending: loadProfilePending,
		error: profileLoadError,
	} = useQuery({
		queryKey: ['profile'],
		queryFn: profileQueryFn,
	})

	// Query for checking email availability
	const { data: isEmailAvailable, isFetching: emailChecking } = useQuery({
		queryKey: [...tanstackKeys.VALID_EMAIL_USERNAME, 'email', debouncedEmail],
		queryFn: () => checkAvailabilityFn(debouncedEmail),
		enabled:
			isValidEmailFormat(debouncedEmail) &&
			// Only check if it's actually a new email
			debouncedEmail !== profile?.email,
	})

	// Mutation for updating the user's email
	const { mutate, isPending: isUpdating } = useMutation({
		mutationFn: profileUpdateFn,
		mutationKey: tanstackKeys.EMAIL_UPDATE,
		onError: (error: AppError) => {
			showToast({
				title:
					error.code === 'UNKNOWN_ERROR'
						? t('auth.genericError')
						: error.message,
				preset: 'error',
			})
		},
		onSuccess: async (updatedUser: User) => {
			showToast({
				title: t('credentials.emailUpdated'),
				preset: 'done',
			})
			// Evict the old profile data and update with the new one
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
			email: inputState.email,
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

		// Check if the new email is the same as the current one
		const isEmailSameAsCurrent = profile?.email === inputState.email
		if (isEmailSameAsCurrent) {
			setErrorState((prev) => ({
				...prev,
				email: t('credentials.sameEmail'),
			}))
			return
		}

		// Email availability check
		if (isEmailAvailable === false && debouncedEmail !== profile?.email) {
			setErrorState((prev) => ({ ...prev, email: t('credentials.emailTaken') }))
			return
		} else {
			setErrorState((prev) => ({ ...prev, email: '' }))
		}

		mutate(payload)
	}

	useEffect(() => {
		if (!profile?.email || !inputState.email) return
		if (!inputState.email) {
			setErrorState((prev) => ({ ...prev, email: '' }))
			return
		}

		// Don't flag issues mid-typing before the debounce loop settles
		if (inputState.email !== debouncedEmail) return

		if (profile.email === debouncedEmail) {
			setErrorState((prev) => ({
				...prev,
				email: t('credentials.sameEmail'),
			}))
			return
		}

		const emailCheck = userSchema.shape.email.safeParse(debouncedEmail)
		if (!emailCheck.success) {
			setErrorState((prev) => ({
				...prev,
				email: emailCheck.error.issues[0]?.message ?? 'Invalid email',
			}))
			return
		}

		if (isEmailAvailable === false) {
			setErrorState((prev) => ({ ...prev, email: t('credentials.emailTaken') }))
		} else {
			setErrorState((prev) => ({ ...prev, email: '' }))
		}
	}, [isEmailAvailable, inputState.email, debouncedEmail, profile?.email])

	// Guard routing fallback for failure configurations
	useEffect(() => {
		if (profileLoadError) {
			showToast({
				title: 'Failed to load profile. Please try again.',
				preset: 'error',
			})
			router.back()
		}
	}, [profileLoadError, router])

	if (loadProfilePending) {
		return (
			<View className="flex-1 items-center justify-center">
				<ActivityIndicator size="large" color={colors.primary} />
				<Text className="mt-3 text-body-medium text-on-surface-variant">
					{t('common.loadingProfile')}
				</Text>
			</View>
		)
	}

	return (
		<KeyboardAwareScrollView>
			<View className="items-center justify-center py-6">
				<ChangeEmailIllustration height={180} color={colors.primary} />
			</View>
			<CredentialChangeHeader
				title={t('credentials.changeEmailTitle')}
				description={t('credentials.changeEmailDescription')}
				currentValue={profile?.email}
			/>
			<View>
				<SectionTitle text={t('credentials.emailDetails')} />
				<EditableProfileInfoCard
					email={inputState.email}
					currentPassword={inputState.currentPassword}
					onInfoChange={handleInputChange}
					isCredentialChanging={true}
					errorState={errorState}
				/>
				<Button
					label={t('common.save')}
					modifier={['full']}
					loading={isUpdating}
					disabled={
						!inputState.email ||
						!inputState.currentPassword ||
						!!errorState.email ||
						inputState.email !== debouncedEmail ||
						emailChecking ||
						isEmailAvailable === false
					}
					onPress={handleSave}
					extraStyles={{ marginTop: 16 }}
				/>
			</View>
		</KeyboardAwareScrollView>
	)
}
