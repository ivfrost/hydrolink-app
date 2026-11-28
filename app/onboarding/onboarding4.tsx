import { useEffect } from 'react'
import { View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'

import { CurrentLocationIllustration } from '@/components/illustrations'
import ButtonColumnWrapper from '@/components/layout/ButtonColumnWrapper'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { areasQueryFn } from '@/queries/areas'

export default function OnboardingStep4() {
	const router = useRouter()
	const { colors, semantic } = useMaterialTheme()

	// This screen is only for users without linked devices.
	useEffect(() => {
		let cancelled = false
		areasQueryFn()
			.then((areas) => {
				if (!cancelled && areas.length > 0) router.replace('/(tabs)/areas')
			})
			.catch(() => {})
		return () => {
			cancelled = true
		}
	}, [router])

	const goToAreas = () => {
		router.replace('/(tabs)/areas')
	}

	return (
		<OnboardContainer>
			<View className="items-center justify-center gap-5">
				<CurrentLocationIllustration
					width={300}
					height={300}
					color={colors.primary}
				/>
				<OnboardTextWrapper>
					<Title text={t('onboarding.addFirstAreaTitle')} />
					<Subtitle>
						{t('onboarding.addFirstAreaSubtitleBeforeCode')}{' '}
						{t('common.linkCode')}{' '}
						{t('onboarding.addFirstAreaSubtitleAfterCode')}
					</Subtitle>
				</OnboardTextWrapper>
			</View>
			<ButtonColumnWrapper>
				<Button
					label={t('onboarding.addArea')}
					modifier={['full']}
					onPress={goToAreas}
					iconPosition="right"
					icon={
						<MaterialIcons
							name="arrow-forward"
							size={22}
							color={semantic.buttonPrimaryText}
						/>
					}
				/>
				<Button
					label={t('onboarding.skipForNow')}
					modifier={['full']}
					onPress={() => router.replace('/')}
					variant="secondary"
				/>
			</ButtonColumnWrapper>
		</OnboardContainer>
	)
}
