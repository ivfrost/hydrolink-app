import { Text, TouchableOpacity, View } from 'react-native'

import { UserAvatar } from '../ui/UserAvatar'

interface ProfileHeaderProps {
	email: string
	fullName?: string
	imageUrl?: string
	handleChooseImage?: () => void
}

export function ProfileHeader({
	email,
	fullName,
	imageUrl,
	handleChooseImage,
}: ProfileHeaderProps) {
	return (
		<View className="flex-row items-center gap-3">
			<TouchableOpacity
				activeOpacity={0.9}
				hitSlop={10}
				onPress={handleChooseImage}
			>
				<UserAvatar imageUrl={imageUrl} seed={email} size={72} />
			</TouchableOpacity>
			<View style={{ flexShrink: 1 }}>
				{fullName && (
					<Text
						numberOfLines={1}
						className="text-headline-small font-medium text-on-background"
					>
						{fullName}
					</Text>
				)}
				{email && (
					<Text
						numberOfLines={1}
						className="mt-1 text-body-medium text-on-surface-variant"
					>
						{email}
					</Text>
				)}
			</View>
		</View>
	)
}
