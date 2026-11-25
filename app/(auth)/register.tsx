import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import {
	AuthError,
	confirmSignUp,
	ConfirmSignUpInput,
	ConfirmSignUpOutput,
	fetchAuthSession,
	resendSignUpCode,
	signUp,
	SignUpInput,
	SignUpOutput,
} from 'aws-amplify/auth'
import * as Burnt from 'burnt'
import { useRouter } from 'expo-router'

import SpiralSvg from '@/assets/images/spiral-30-svgrepo-com.svg'
import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

type Step = 'signup' | 'confirm'

interface SignUpForm {
	fullName: string
	username: string
	email: string
	password: string
}

type Field = 'fullName' | 'username' | 'email' | 'password' | 'confirmationCode'
type ErrorState = Partial<Record<Field, string>>

// Cognito exception names surfaced by Amplify's AuthError, mapped to the field
// they belong to and friendly copy to show the user.
const signUpErrors: Record<string, { field: Field; message: string }> = {
	UsernameExistsException: {
		field: 'email',
		message: t('auth.createAccountFailed'),
	},
	InvalidPasswordException: {
		field: 'password',
		message: t('auth.passwordNotValid'),
	},
	InvalidParameterException: {
		field: 'email',
		message: t('auth.checkDetails'),
	},
	LimitExceededException: {
		field: 'password',
		message: t('auth.tooManyAttempts'),
	},
	TooManyRequestsException: {
		field: 'password',
		message: t('auth.tooManyAttempts'),
	},
}

const confirmErrors: Record<string, { field: Field; message: string }> = {
	CodeMismatchException: {
		field: 'confirmationCode',
		message: t('auth.invalidCode'),
	},
	ExpiredCodeException: {
		field: 'confirmationCode',
		message: t('auth.expiredCode'),
	},
	TooManyRequestsException: {
		field: 'confirmationCode',
		message: t('auth.tooManyAttempts'),
	},
}

export default function Register() {
	const { colors, semantic } = useMaterialTheme()
	const router = useRouter()
	const [step, setStep] = useState<Step>('signup')
	const [form, setForm] = useState<SignUpForm>({
		fullName: '',
		username: '',
		email: '',
		password: '',
	})
	const [confirmationCode, setConfirmationCode] = useState('')
	const [errorState, setErrorState] = useState<ErrorState>({})
	const [checkingAuth, setCheckingAuth] = useState(true)
	// Seconds left before another code can be requested. Cognito rate-limits
	// resends, so keep the button disabled instead of surfacing an error.
	const [resendCooldown, setResendCooldown] = useState(0)

	useEffect(() => {
		if (resendCooldown === 0) return
		const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000)
		return () => clearTimeout(timer)
	}, [resendCooldown])

	// The wizard can deep-link to hydrolink://register. A signed-in user must
	// not see the registration form.
	useEffect(() => {
		let cancelled = false

		const checkAuth = async () => {
			try {
				const { tokens } = await fetchAuthSession()
				if (cancelled) return
				if (tokens?.idToken) {
					router.replace('/')
					return
				}
			} catch {
				// Not signed in; stay on the form.
			}
			if (!cancelled) setCheckingAuth(false)
		}

		void checkAuth()
		return () => {
			cancelled = true
		}
	}, [router])

	const handleInputChange = (field: keyof SignUpForm, value: string) => {
		setForm((prev) => ({ ...prev, [field]: value }))
		setErrorState((prev) => ({ ...prev, [field]: '' }))
	}

	const { mutate: signUpMutate, isPending: signUpPending } = useMutation<
		SignUpOutput,
		AuthError,
		SignUpInput
	>({
		mutationFn: (input) => signUp(input),
		onSuccess: ({ nextStep }) => {
			if (nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
				Burnt.toast({
					title: t('auth.codeSent'),
					preset: 'done',
				})
				setStep('confirm')
				setResendCooldown(60)
			}
		},
		onError: (error) => {
			const known = signUpErrors[error.name]
			if (known) {
				setErrorState((prev) => ({ ...prev, [known.field]: known.message }))
				return
			}
			Burnt.toast({
				title: t('auth.genericError'),
				preset: 'error',
			})
		},
	})

	const { mutate: confirmMutate, isPending: confirmPending } = useMutation<
		ConfirmSignUpOutput,
		AuthError,
		ConfirmSignUpInput
	>({
		mutationFn: (input) => confirmSignUp(input),
		onSuccess: ({ isSignUpComplete }) => {
			if (isSignUpComplete) {
				Burnt.toast({
					title: t('auth.accountConfirmed'),
					preset: 'done',
				})
				router.replace('/(auth)/signin')
			}
		},
		onError: (error) => {
			const known = confirmErrors[error.name]
			if (known) {
				setErrorState((prev) => ({ ...prev, [known.field]: known.message }))
				return
			}
			Burnt.toast({
				title: t('auth.genericError'),
				preset: 'error',
			})
		},
	})

	const { mutate: resendMutate, isPending: resendPending } = useMutation<
		void,
		AuthError,
		string
	>({
		mutationFn: async (username) => {
			await resendSignUpCode({ username })
		},
		onSuccess: () => {
			Burnt.toast({
				title: t('auth.newCodeSent'),
				preset: 'done',
			})
			setResendCooldown(60)
		},
		onError: () => {
			Burnt.toast({
				title: t('auth.resendFailed'),
				preset: 'error',
			})
		},
	})

	const handleSignUp = () => {
		const nextErrors: ErrorState = {}
		if (form.fullName.trim().length < 6) {
			nextErrors.fullName = t('auth.invalidFullName')
		}
		if (form.username.trim().length < 5) {
			nextErrors.username = t('auth.invalidUsername')
		}
		if (!form.email.trim() || !form.email.includes('@')) {
			nextErrors.email = t('auth.invalidEmail')
		}
		if (!form.password) nextErrors.password = t('auth.passwordRequired')

		if (Object.keys(nextErrors).length > 0) {
			setErrorState(nextErrors)
			return
		}

		setErrorState({})
		signUpMutate({
			username: form.email,
			password: form.password,
			options: {
				userAttributes: {
					email: form.email,
					name: form.fullName,
					preferred_username: form.username,
				},
			},
		})
	}

	const handleConfirm = () => {
		if (!confirmationCode.trim()) {
			setErrorState((prev) => ({
				...prev,
				confirmationCode: t('auth.enterCode'),
			}))
			return
		}
		setErrorState((prev) => ({ ...prev, confirmationCode: '' }))
		confirmMutate({ username: form.email, confirmationCode })
	}

	const isSignUpDisabled =
		!form.fullName ||
		!form.username ||
		!form.email ||
		!form.password ||
		signUpPending
	const isConfirmDisabled = !confirmationCode || confirmPending

	const errorText = (field: Field) =>
		errorState[field] ? (
			<Text className="mt-1 text-body-medium text-status-fault">
				{errorState[field]}
			</Text>
		) : null

	if (checkingAuth) {
		return (
			<View className="flex-1 items-center justify-center">
				<ActivityIndicator size="large" color={colors.primary} />
			</View>
		)
	}

	return (
		<>
			<KeyboardAwareScrollView>
				<View className="mb-4 w-full items-center">
					<View
						className="mb-3 items-center justify-center rounded-md3-lg"
						style={{
							backgroundColor: colors.primaryContainer,
							width: 68,
							height: 68,
						}}
					>
						<SpiralSvg width={36} height={36} color={colors.primary} />
					</View>
					<Text className="text-center text-headline-small font-medium text-on-background">
						{step === 'signup'
							? t('auth.createYourAccount')
							: t('auth.confirmYourEmail')}
					</Text>
					{step === 'confirm' && (
						<Text className="mt-1 text-center text-body-medium text-on-surface-variant">
							Enter the code we sent to {form.email}
						</Text>
					)}
				</View>

				{step === 'signup' ? (
					<View className="w-full gap-6">
						<View>
							<Input
								label={t('auth.fullName')}
								value={form.fullName}
								autoCorrect={false}
								onChangeText={(value) => handleInputChange('fullName', value)}
								labelBackground={semantic.surfaceOverlay}
							/>
							{errorText('fullName')}
						</View>
						<View>
							<Input
								label={t('auth.username')}
								value={form.username}
								autoCapitalize="none"
								autoCorrect={false}
								onChangeText={(value) => handleInputChange('username', value)}
								labelBackground={semantic.surfaceOverlay}
							/>
							{errorText('username')}
						</View>
						<View>
							<Input
								label={t('auth.email')}
								value={form.email}
								keyboardType="email-address"
								autoCapitalize="none"
								autoCorrect={false}
								onChangeText={(value) => handleInputChange('email', value)}
								labelBackground={semantic.surfaceOverlay}
							/>
							{errorText('email')}
						</View>
						<View>
							<Input
								label={t('auth.password')}
								value={form.password}
								autoCapitalize="none"
								autoCorrect={false}
								secureTextEntry
								onChangeText={(value) => handleInputChange('password', value)}
								onSubmitEditing={handleSignUp}
								labelBackground={semantic.surfaceOverlay}
							/>
							{errorText('password')}
						</View>
					</View>
				) : (
					<View className="w-full gap-6">
						<View>
							<Input
								label={t('auth.confirmationCode')}
								value={confirmationCode}
								keyboardType="number-pad"
								autoCapitalize="none"
								autoCorrect={false}
								onChangeText={(value) => {
									setConfirmationCode(value)
									setErrorState((prev) => ({
										...prev,
										confirmationCode: '',
									}))
								}}
								onSubmitEditing={handleConfirm}
								labelBackground={semantic.surfaceOverlay}
							/>
							{errorText('confirmationCode')}
						</View>
						<Button
							label={
								resendPending
									? t('auth.sending')
									: resendCooldown > 0
										? `Resend in ${resendCooldown}s`
										: t('auth.resendCode')
							}
							variant="tertiary"
							onPress={() => resendMutate(form.email)}
							disabled={resendPending || resendCooldown > 0}
						/>
					</View>
				)}

				{step === 'signup' ? (
					<Button
						label={t('auth.createAccount')}
						variant="primary"
						modifier={['full']}
						loading={signUpPending}
						onPress={handleSignUp}
						disabled={isSignUpDisabled}
						iconPosition="right"
						icon={
							<MaterialIcons
								name="arrow-forward"
								size={22}
								color={semantic.buttonPrimaryText}
							/>
						}
					/>
				) : (
					<Button
						label={t('auth.confirm')}
						variant="primary"
						modifier={['full']}
						loading={confirmPending}
						onPress={handleConfirm}
						disabled={isConfirmDisabled}
						iconPosition="right"
						icon={
							<MaterialIcons
								name="arrow-forward"
								size={22}
								color={semantic.buttonPrimaryText}
							/>
						}
					/>
				)}
			</KeyboardAwareScrollView>
		</>
	)
}
