import { View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

import Button from '../ui/Button'

interface StickyActionButtonsProps {
	disabled: boolean
	onSave: () => void
	onDiscard: () => void
	isLoading?: boolean
	bottomInset?: number
}

export function StickyActionButtons({
	disabled,
	onSave,
	onDiscard,
	isLoading = false,
	bottomInset = 0,
}: StickyActionButtonsProps) {
	const { colors, semantic } = useMaterialTheme()
	const discardColor = !disabled
		? semantic.buttonSecondaryText
		: semantic.textMuted
	const saveColor = !disabled ? semantic.buttonPrimaryText : semantic.textMuted

	return (
		<View
			style={{
				flexDirection: 'row',
				gap: 8,
				paddingHorizontal: 16,
				backgroundColor: semantic.surfaceOverlay,
				paddingTop: 8,
				paddingBottom: bottomInset + 8,
				borderTopWidth: 1,
				borderTopColor: colors.outlineVariant,
				shadowColor: semantic.textPrimary,
				shadowOffset: { width: 0, height: -2 },
				shadowOpacity: 0.1,
				shadowRadius: 8,
				height: 90,
				elevation: 6,
			}}
		>
			<Button
				variant="secondary"
				onPress={onDiscard}
				icon={
					<MaterialCommunityIcons
						name="undo-variant"
						size={22}
						color={discardColor}
					/>
				}
				extraStyles={{
					flex: 1,
					height: 54,
					justifyContent: 'center',
					alignItems: 'center',
					backgroundColor: !disabled
						? semantic.buttonSecondary
						: semantic.buttonDisabled,
					opacity: !disabled ? 1 : 0.4,
				}}
				disabled={disabled || isLoading}
				label={t('common.discard')}
			/>
			<Button
				label={t('common.save')}
				variant="primary"
				onPress={onSave}
				icon={
					<MaterialCommunityIcons
						name="content-save-outline"
						size={22}
						color={saveColor}
					/>
				}
				extraStyles={{
					flex: 1,
					height: 54,
					backgroundColor: !disabled
						? semantic.buttonPrimary
						: semantic.buttonDisabled,
					opacity: !disabled ? 1 : 0.4,
				}}
				disabled={disabled}
				loading={isLoading}
			/>
		</View>
	)
}
