import React from 'react'
import { Pressable, Text, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

import HeadingIcon from './HeadingIcon'

export interface CardItemProps {
	title: string
	titleFontWeight?: '400' | '500' | '600' | '700'
	titleColor?: string
	subtitle?: string | React.ReactNode
	icon?:
		| keyof typeof MaterialCommunityIcons.glyphMap
		| keyof typeof MaterialIcons.glyphMap
	iconSize?: number
	statusColor: string
	statusBg: string
	onPress?: () => void
	rightElement?: React.ReactNode
	bottomElement?: React.ReactNode
	disabled?: boolean
	compact?: boolean
	multiline?: boolean
	verticalPadding?: number
	hideTitle?: boolean
}

export default function CardItem({
	title,
	titleFontWeight = '600',
	titleColor,
	subtitle,
	icon,
	iconSize,
	statusColor,
	statusBg,
	onPress,
	rightElement,
	bottomElement,
	disabled = false,
	compact = false,
	multiline = false,
	verticalPadding,
	hideTitle = false,
}: CardItemProps) {
	const { semantic, rippleColor } = useMaterialTheme()
	const paddingVertical = verticalPadding ?? 16
	const rowClassName = compact
		? 'w-full flex-1 gap-2 px-4'
		: 'w-full flex-1 gap-4 px-4'

	const content = (
		<>
			<View className="flex-row items-center gap-4">
				{icon && (
					<HeadingIcon
						icon={icon}
						iconSize={iconSize ?? 22}
						statusColor={statusColor}
						statusBg={statusBg}
					/>
				)}

				<View className="flex-1 flex-row items-center justify-between">
					<View className="flex-1">
						{!hideTitle && (
							<Text
								className="text-body-large"
								style={{
									fontWeight: titleFontWeight,
									color: disabled
										? semantic.buttonDisabledText
										: (titleColor ?? semantic.textPrimary),
								}}
								numberOfLines={multiline ? 3 : 1}
							>
								{title}
							</Text>
						)}
						{subtitle &&
							(typeof subtitle === 'string' ? (
								<Text
									className="text-body-medium text-on-surface-variant"
									numberOfLines={multiline ? 3 : 1}
								>
									{subtitle}
								</Text>
							) : (
								<View style={{ flexShrink: 1 }}>{subtitle}</View>
							))}
					</View>

					{rightElement && (
						<View className="items-end justify-center overflow-hidden pl-3">
							{rightElement}
						</View>
					)}
				</View>
			</View>

			{bottomElement && <View className="w-full">{bottomElement}</View>}
		</>
	)

	if (!onPress) {
		return (
			<View className={rowClassName} style={{ paddingVertical }}>
				{content}
			</View>
		)
	}

	return (
		<Pressable
			onPress={onPress}
			disabled={disabled}
			accessibilityRole="button"
			android_ripple={disabled ? undefined : { color: rippleColor }}
			unstable_pressDelay={80}
			className={rowClassName}
			style={{ paddingVertical }}
		>
			{content}
		</Pressable>
	)
}
