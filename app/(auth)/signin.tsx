import { useState } from 'react'
import { Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import {
	AuthError,
	fetchAuthSession,
	signIn,
	SignInInput,
	SignInOutput,
} from 'aws-amplify/auth'
import { useLocalSearchParams, useRouter } from 'expo-router'

import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Logo from '@/components/ui/Logo'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { verifySyncFn } from '@/queries/auth'

interface SignInForm {
	username: string
	password: string
}

type ErrorState = Partial<Record<'username' | 'password', string>>

const signInErrors: Record<
	string,
	{ field: keyof ErrorState; message: string }
> = {
	// Keep every credential failure identical so the screen never reveals
	// whether an account exists for the address.
	NotAuthorizedException: {
		field: 'password',
		message: t('auth.invalidCredentials'),
	},
	UserNotFoundException: {
		field: 'password',
		message: t('auth.invalidCredentials'),
	},
	UserNotConfirmedException: {
		field: 'password',
		message: t('auth.invalidCredentials'),
	},
	TooManyRequestsException: {
		field: 'password',
		message: t('auth.tooManyAttempts'),
	},
}

export default function SignIn() {
	const { semantic } = useMaterialTheme()
	const router = useRouter()
	const { scanned } = useLocalSearchParams<{ scanned?: string }>()
	const [form, setForm] = useState<SignInForm>({ username: '', password: '' })
	const [errorState, setErrorState] = useState<ErrorState>({})

	const { mutate, isPending } = useMutation<
		SignInOutput,
		AuthError,
		SignInInput
	>({
		mutationFn: (input) => signIn(input),
		onSuccess: async ({ isSignedIn, nextStep }) => {
			if (!isSignedIn || nextStep.signInStep !== 'DONE') {
				setErrorState({
					password: t('auth.extraVerification'),
				})
				return
			}

			try {
				const { tokens } = await fetchAuthSession()
				const idToken = tokens?.idToken?.toString()
				if (!idToken) {
					setErrorState({
						password: t('auth.sessionFailed'),
					})
					return
				}

				await verifySyncFn()
				if (scanned) {
					router.replace({
						pathname: '/(tabs)/areas',
						params: { scanned },
					})
				} else {
					router.replace('/onboarding/onboarding4')
				}
			} catch {
				setErrorState({
					password: t('auth.sessionFailed'),
				})
			}
		},
		onError: (error) => {
			const known = signInErrors[error.name]
			if (known) {
				setErrorState((prev) => ({ ...prev, [known.field]: known.message }))
				return
			}
			setErrorState((prev) => ({
				...prev,
				password: t('auth.genericError'),
			}))
		},
	})

	const handleInputChange = (field: keyof SignInForm, value: string) => {
		setForm((prev) => ({ ...prev, [field]: value }))
		setErrorState((prev) => ({ ...prev, [field]: '' }))
	}

	const handleSignIn = () => {
		const nextErrors: ErrorState = {}
		if (!form.username.trim() || !form.username.includes('@')) {
			nextErrors.username = t('auth.invalidEmail')
		}
		if (!form.password) nextErrors.password = t('auth.passwordRequired')

		if (Object.keys(nextErrors).length > 0) {
			setErrorState(nextErrors)
			return
		}

		setErrorState({})
		mutate({ username: form.username, password: form.password })
	}

	const errorText = (field: keyof ErrorState) =>
		errorState[field] ? (
			<Text
				className="mt-1 text-body-medium text-status-fault"
				accessibilityLiveRegion="polite"
			>
				{errorState[field]}
			</Text>
		) : null

	return (
		<>
			<KeyboardAwareScrollView>
				<View className="mb-4 w-full items-center justify-center">
					<Logo />
					<Text
						className="text-center text-headline-small font-medium text-on-background"
						style={{ fontFamily: 'Inter_500Medium' }}
					>
						{t('auth.welcomeBack')}
					</Text>
					<Text
						className="mt-1 text-center text-on-surface-variant"
						style={{
							fontFamily: 'Inter_400Regular',
							fontSize: 15,
							lineHeight: 22,
						}}
					>
						{t('auth.signInToContinue')}
					</Text>
				</View>

				<View className="w-full gap-4">
					<View>
						<Input
							label={t('auth.email')}
							value={form.username}
							keyboardType="email-address"
							autoCapitalize="none"
							autoCorrect={false}
							onChangeText={(value) => handleInputChange('username', value)}
							labelBackground={semantic.surfaceRaised}
						/>
						{errorText('username')}
					</View>
					<View>
						<Input
							label={t('auth.password')}
							value={form.password}
							autoCapitalize="none"
							autoCorrect={false}
							autoComplete="password"
							onChangeText={(value) => handleInputChange('password', value)}
							labelBackground={semantic.surfaceRaised}
							onSubmitEditing={handleSignIn}
							textContentType="password"
							secureTextEntry
						/>
						{errorText('password')}
					</View>
				</View>

				<Button
					label={t('auth.signIn')}
					modifier={['full']}
					onPress={handleSignIn}
					iconPosition="right"
					loading={isPending}
					icon={
						<MaterialIcons
							name="arrow-forward"
							size={22}
							color={semantic.buttonPrimaryText}
						/>
					}
				/>
			</KeyboardAwareScrollView>
		</>
	)
}
