import { Text, View } from 'react-native'

import { fetchAuthSession } from '@aws-amplify/core'
import { useRouter } from 'expo-router'

import WebDevicesIllustration from '@/assets/images/onboarding/undraw_web-devices_i15y.svg'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function OnboardingStep1() {
	const router = useRouter()
	const { colors } = useMaterialTheme()

	const handleNextStep = () => {
		// TODO: check whether the user already has linked areas and skip
		const checkToken = async () => {
			await fetchAuthSession()
		}
		try {
			checkToken()
			// router.replace('/onboarding/onboarding4')
		} catch {
			router.push('/onboarding/onboarding2')
		}
	}

	return (
		<OnboardContainer>
			<Text className="text-center text-headline-medium font-medium text-on-background">
				Hydrolink
			</Text>
			<View className="items-center justify-center gap-5">
				<WebDevicesIllustration
					width={300}
					height={230}
					color={colors.primary}
				/>
				<OnboardTextWrapper>
					<Title text={t('onboarding.welcomeTitle')} />
					<Subtitle text={t('onboarding.welcomeSubtitle')} />
				</OnboardTextWrapper>
			</View>
			<Button label={t('onboarding.getStarted')} onPress={handleNextStep} />
		</OnboardContainer>
	)
}
