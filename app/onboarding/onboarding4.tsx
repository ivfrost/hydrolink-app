import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { CurrentLocationIllustration } from '@/components/illustrations'
import ButtonColumnWrapper from '@/components/layout/ButtonColumnWrapper'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { areasQueryFn } from '@/queries/areas'

export default function OnboardingStep4() {
	const router = useRouter()
	const { colors, semantic } = useMaterialTheme()

	// This screen is only for users without linked areas.
	const { data: areas, isPending } = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
	})

	useEffect(() => {
		if (areas && areas.length > 0) router.replace('/(tabs)/areas')
	}, [areas, router])

	const goToAreas = () => {
		router.replace('/(tabs)/areas')
	}

	// Do not paint the add-area screen before the areas arrive, or it flashes
	// after every sign-in.
	if (isPending || (areas && areas.length > 0)) {
		return (
			<View className="flex-1 items-center justify-center">
				<ActivityIndicator size="large" color={colors.primary} />
			</View>
		)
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
