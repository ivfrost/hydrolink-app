import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'

import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import BottomSheet from '@gorhom/bottom-sheet'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Burnt from 'burnt'
import { useLocalSearchParams, useRouter } from 'expo-router'

import CurrentLocationIllustration from '@/assets/images/onboarding/undraw_current-location_c8qn.svg'
import HydroBSheet from '@/components/layout/BottomSheet'
import ButtonColumnWrapper from '@/components/layout/ButtonColumnWrapper'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import BottomSheetInput from '@/components/ui/BottomSheetInput'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { areaLinkMutationFn } from '@/mutations/areas'
import { areasQueryFn } from '@/queries/areas'
import { useOnboarding } from '@/stores/onboardingStore'
import { AppError } from '@/types/api'

export default function OnboardingStep4() {
	const queryClient = useQueryClient()
	const { colors, semantic } = useMaterialTheme()
	const bottomSheetRef = useRef<BottomSheet>(null)
	const router = useRouter()
	const [linkCode, setLinkCode] = useState('')
	const [isLinkingScanned, setIsLinkingScanned] = useState(false)
	const { scanned } = useLocalSearchParams<{ scanned?: string }>()
	const setHasOnboarded = useOnboarding().setHasOnboarded

	// Mutation for linking an area
	const { mutate, isPending: linkPending } = useMutation({
		mutationKey: tanstackKeys.AREA_LINK,
		mutationFn: areaLinkMutationFn,
		onSuccess: () => {
			setHasOnboarded(true)
			Burnt.toast({ title: t('areas.linkedSuccess'), preset: 'done' })
			queryClient.refetchQueries({ queryKey: ['areas'] })
			router.replace('/(tabs)/areas')
		},
		onError: (error: AppError) => {
			setIsLinkingScanned(false)
			Burnt.toast({
				title:
					error.code === 'UNKNOWN_ERROR'
						? 'An unknown error occurred. Please try again later.'
						: error.message,
				preset: 'error',
			})
		},
	})

	// Query for fetching user's areas
	const { data: areas, isPending: fetchAreasPending } = useQuery({
		queryKey: tanstackKeys.AREAS,
		queryFn: areasQueryFn,
	})

	// Skip onboarding if the user already has linked areas
	useEffect(() => {
		if (fetchAreasPending) {
			return
		}
		if (areas && areas.length > 0) {
			router.replace('/(tabs)/areas')
		}
	}, [router, areas, fetchAreasPending])

	// Effect to handle received scanned code from QR scanner
	useEffect(() => {
		if (!scanned) return

		const cleanedCode = scanned.trim()

		if (cleanedCode.length === 32) {
			setIsLinkingScanned(true)
			mutate(cleanedCode)
		} else {
			Burnt.toast({ title: t('areas.linkCodeInvalid') })
		}

		// Clear the navigation parameter immediately so the same code
		// doesn't accidentally re-execute if the screen re-focuses
		router.setParams({ scanned: undefined })
	}, [scanned, mutate, router])

	if (
		fetchAreasPending ||
		(areas && areas.length > 0) ||
		isLinkingScanned ||
		linkPending
	) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<ActivityIndicator size="large" color={colors.primary} />
			</View>
		)
	}

	// Handler to go to the QR code scanner screen
	const handleGoScan = () => {
		bottomSheetRef.current?.close()
		router.push({ pathname: '/(area)/scan', params: { from: 'onboarding' } })
	}

	// Handler for submitting the link code
	const handleLinkCodeSubmit = () => {
		if (linkCode.length !== 32) {
			Burnt.dismissAllAlerts()
			Burnt.toast({ title: t('areas.linkCodeInvalid') })
			return
		}
		bottomSheetRef.current?.close()
		mutate(linkCode)
		console.log('Link code submitted:', linkCode)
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
						<Text
							className="font-medium text-on-background"
							style={{ fontVariant: ['small-caps'] }}
						>
							{t('areas.enterLinkCode')}
						</Text>{' '}
						{t('onboarding.addFirstAreaSubtitleAfterCode')}
					</Subtitle>
				</OnboardTextWrapper>
			</View>
			<ButtonColumnWrapper>
				<Button
					label={t('onboarding.addArea')}
					onPress={() => bottomSheetRef.current?.expand()}
					iconPosition="right"
					disabled={fetchAreasPending}
					icon={
						linkPending ? (
							<ActivityIndicator
								size="small"
								color={
									fetchAreasPending
										? semantic.buttonDisabledText
										: semantic.buttonPrimaryText
								}
							/>
						) : (
							<MaterialIcons
								name="add"
								size={22}
								color={
									fetchAreasPending
										? semantic.buttonDisabledText
										: semantic.buttonPrimaryText
								}
							/>
						)
					}
				/>
				<Button
					label={t('onboarding.skipForNow')}
					onPress={() => router.replace('/')}
					variant="secondary"
				/>
			</ButtonColumnWrapper>
			<HydroBSheet ref={bottomSheetRef} snapPoints={[364]}>
				<Button
					label={t('areas.scanQrCode')}
					modifier={['tall', 'full']}
					disabled={fetchAreasPending}
					icon={
						<MaterialIcons
							name="qr-code-scanner"
							size={22}
							color={semantic.buttonPrimaryText}
						/>
					}
					onPress={handleGoScan}
				/>
				<View className="my-3 w-full flex-row items-center gap-6">
					<View
						style={{
							backgroundColor: colors.outlineVariant,
							height: 2,
							flex: 1,
						}}
					/>
					<Text className="text-body-medium text-on-surface-variant">
						or enter manually
					</Text>
					<View
						style={{
							width: 'auto',
							backgroundColor: colors.outlineVariant,
							height: 2,
							flex: 1,
						}}
					/>
				</View>
				<View className="gap-6">
					<View>
						<BottomSheetInput
							label={t('areas.enterLinkCode')}
							value={linkCode}
							onChangeText={setLinkCode}
							onSubmitEditing={handleLinkCodeSubmit}
							labelBackground={semantic.surfaceRaised}
						/>
					</View>
					<Button
						label={'Submit'}
						variant="secondary"
						modifier={['tall', 'full']}
						disabled={linkCode.length !== 32 || linkPending}
						onPress={handleLinkCodeSubmit}
						iconPosition="right"
						icon={
							<MaterialIcons
								name="arrow-forward"
								size={22}
								color={
									linkCode.length !== 32 || linkPending
										? semantic.buttonDisabledText
										: semantic.buttonSecondaryText
								}
							/>
						}
					/>
				</View>
			</HydroBSheet>
		</OnboardContainer>
	)
}
