import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

import HeadingIcon from './HeadingIcon'

interface EditableInfoCardItemProps extends TextInputProps {
	label: string
	text: string
	error?: string
	icon:
		| keyof typeof MaterialCommunityIcons.glyphMap
		| keyof typeof MaterialIcons.glyphMap
	renderBottom?: () => React.ReactNode
}

export default function EditableInfoCardItem({
	label,
	text,
	error,
	icon,
	renderBottom,
	...props
}: EditableInfoCardItemProps) {
	const { colors, semantic } = useMaterialTheme()

	const styles = StyleSheet.create({
		cardContainer: {
			width: '100%',
		},
		row: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 16,
			padding: 16,
		},
		inputMetaGroup: {
			flex: 1,
			gap: 4,
		},
		label: {
			// MD3 body-small: 12/16, tracking 0.4
			fontSize: 12,
			lineHeight: 16,
			letterSpacing: 0.4,
			marginBottom: 4,
			color: colors.outline,
			fontWeight: '400',
		},
		text: {
			// MD3 body-large: 16/24, tracking 0.5
			fontSize: 16,
			lineHeight: 24,
			letterSpacing: 0.5,
			color: colors.onBackground,
		},
		input: {
			padding: 0,
			margin: 0,
			borderBottomWidth: 1,
			borderBottomColor: colors.outlineVariant,
			paddingBottom: 4,
		},
		bottomContainer: {
			width: '100%',
		},
	})

	return (
		<View style={styles.cardContainer}>
			{/* Upper Input Row */}
			<View style={styles.row}>
				<HeadingIcon
					icon={icon}
					statusColor={colors.primary}
					statusBg={semantic.iconTint}
				/>
				<View style={styles.inputMetaGroup}>
					<Text style={styles.label}>{label}</Text>
					{props.editable ? (
						<>
							<TextInput
								value={text}
								style={[styles.text, styles.input]}
								placeholderTextColor={colors.outline}
								{...props}
							/>
							{error && (
								<Text
									style={{
										color: semantic.fault,
										fontSize: 12,
										lineHeight: 16,
										letterSpacing: 0.4,
									}}
								>
									{error}
								</Text>
							)}
						</>
					) : (
						<Text style={styles.text}>{text}</Text>
					)}
				</View>
			</View>

			{/* Full-width Bottom Container */}
			{renderBottom && (
				<View style={styles.bottomContainer}>{renderBottom()}</View>
			)}
		</View>
	)
}
