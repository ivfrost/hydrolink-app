import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native'

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

import { UserAvatar } from '../ui/UserAvatar'

export interface UserCardProps {
	name: string
	email: string
	imageUrl?: string
	avatarSize?: number | undefined
	extraStyles?: StyleProp<ViewStyle>
	onPress?: () => void
	unavailable?: boolean
}

export function UserCard({
	name,
	email,
	imageUrl,
	avatarSize,
	extraStyles,
	onPress,
	unavailable = false,
}: UserCardProps) {
	const { colors, semantic, rippleColor } = useMaterialTheme()
	const raisedBackground = colors.surfaceContainer

	return (
		<Pressable
			className="flex-row items-center gap-4 overflow-hidden rounded-md3-lg p-4"
			style={[{ backgroundColor: raisedBackground, elevation: 0 }, extraStyles]}
			onPress={onPress}
			disabled={unavailable}
			android_ripple={onPress && !unavailable ? { color: rippleColor } : undefined}
			unstable_pressDelay={onPress ? 80 : undefined}
		>
			<UserAvatar imageUrl={imageUrl} seed={email} size={avatarSize} />
			<View className="flex-1">
				<Text
					className="text-title-medium font-medium"
					style={{
						color: unavailable
							? semantic.buttonDisabledText
							: semantic.textPrimary,
					}}
				>
					{name}
				</Text>
				<Text className="mt-1 text-body-medium text-on-surface-variant">
					{email}
				</Text>
			</View>
			{unavailable ? (
				<Text className="text-label-medium text-outline">
					{t('common.unavailable')}
				</Text>
			) : onPress ? (
				<MaterialCommunityIcons
					name="chevron-right"
					size={22}
					color={colors.outline}
				/>
			) : null}
		</Pressable>
	)
}
