import { useEffect } from 'react'
import { View } from 'react-native'

import { fetchAuthSession } from '@aws-amplify/core'
import { useRouter } from 'expo-router'

import { LoginIllustration } from '@/components/illustrations'
import ButtonColumnWrapper from '@/components/layout/ButtonColumnWrapper'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function OnboardingStep2() {
	const router = useRouter()
	const { colors } = useMaterialTheme()

	useEffect(() => {
		// TODO: check whether the user already has linked areas and skip
		const checkToken = async () => {
			await fetchAuthSession()
		}
		try {
			checkToken()
			// router.replace('/onboarding/onboarding4')
		} catch {
			// User has no token so they can stay on this screen
		}
	}, [router])

	return (
		<OnboardContainer>
			<View className="items-center justify-center gap-5">
				<LoginIllustration width={260} height={290} color={colors.primary} />
				<OnboardTextWrapper>
					<Title text={t('onboarding.signInTitle')} />
					<Subtitle text={t('onboarding.signInSubtitle')} />
				</OnboardTextWrapper>
			</View>
			<ButtonColumnWrapper>
				<Button
					label={t('onboarding.signIn')}
					modifier={['full']}
					onPress={() => router.push('/(auth)/signin')}
				/>
				<Button
					label={t('onboarding.createAccount')}
					modifier={['full']}
					variant="tertiary"
					onPress={() => router.push('/(auth)/register')}
				/>
			</ButtonColumnWrapper>
		</OnboardContainer>
	)
}
