import { RefObject } from 'react'
import { Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { Portal } from '@gorhom/portal'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import BottomSheet from '@/components/layout/BottomSheet'
import BottomSheetInput from '@/components/ui/BottomSheetInput'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

import Button from '../ui/Button'

export interface AreaBottomSheetProps {
	bottomSheetRef: RefObject<BottomSheetMethods | null>
	linkCode: string
	onScanPress: () => void
	setLinkCode: (value: string) => void
	onLinkCodeSubmit: () => void
	linkPending: boolean
	serverUnavailable: boolean
}

export default function AreaBottomSheet({
	bottomSheetRef,
	linkCode,
	onScanPress,
	setLinkCode,
	onLinkCodeSubmit,
	linkPending,
	serverUnavailable,
}: AreaBottomSheetProps) {
	const { colors, semantic, mode } = useMaterialTheme()
	const insets = useSafeAreaInsets()
	const raisedBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	return (
		<Portal>
			<BottomSheet
				ref={bottomSheetRef}
				// Fixed height: with dynamic sizing, a downward drag re-measured
				// the content and collapsed the sheet to the handle.
				snapPoints={[Math.round(340 + insets.bottom)]}
				extraStyles={{ paddingBottom: insets.bottom + 32 }}
			>
				<Button
					label={t('areas.scanQrCode')}
					modifier={['tall', 'full']}
					icon={
						<MaterialIcons
							name="qr-code-scanner"
							size={22}
							color={semantic.buttonPrimaryText}
						/>
					}
					onPress={onScanPress}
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
						{t('ui.orEnterManually')}
					</Text>
					<View
						style={{
							backgroundColor: colors.outlineVariant,
							height: 2,
							flex: 1,
						}}
					/>
				</View>
				<View className="gap-3">
					<BottomSheetInput
						label={t('areas.enterLinkCode')}
						value={linkCode}
						onChangeText={setLinkCode}
						onSubmitEditing={onLinkCodeSubmit}
						labelBackground={raisedBackground}
					/>
					<Button
						label={t('areas.submit')}
						variant="secondary"
						modifier={['tall', 'full']}
						loading={linkPending}
						disabled={
							serverUnavailable || linkCode.length !== 32 || linkPending
						}
						onPress={onLinkCodeSubmit}
						iconPosition="right"
						icon={
							<MaterialIcons
								name="arrow-forward"
								size={22}
								color={
									linkCode.length !== 32 || linkPending
										? semantic.textMuted
										: semantic.buttonSecondaryText
								}
							/>
						}
					/>
				</View>
			</BottomSheet>
		</Portal>
	)
}
