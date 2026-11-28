import { Text } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

import CardItem from './CardItem'

interface SimpleCardItemProps {
	label: string
	icon:
		| keyof typeof MaterialCommunityIcons.glyphMap
		| keyof typeof MaterialIcons.glyphMap
	modifiers?: string[]
	disabled?: boolean
	onPress?: () => void
	compact?: boolean
}

export default function SimpleCardItem({
	label,
	icon,
	modifiers,
	disabled,
	onPress,
	compact = false,
}: SimpleCardItemProps) {
	const { colors, semantic } = useMaterialTheme()
	const isFault = modifiers?.includes('fault')

	return (
		<CardItem
			title={label}
			titleFontWeight="500"
			titleColor={isFault ? semantic.fault : semantic.textPrimary}
			icon={icon}
			statusColor={isFault ? semantic.fault : colors.primary}
			statusBg={isFault ? semantic.faultBg : semantic.iconTint}
			rightElement={
				disabled ? (
					<Text className="text-label-medium text-outline">
						{t('common.unavailable')}
					</Text>
				) : (
					<MaterialCommunityIcons
						name="chevron-right"
						size={22}
						color={semantic.textMuted}
					/>
				)
			}
			disabled={disabled}
			compact={compact}
			onPress={onPress}
		/>
	)
}
