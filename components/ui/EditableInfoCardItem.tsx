import React, { useRef } from 'react'
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

import Button from './Button'
import HeadingIcon from './HeadingIcon'

interface EditableInfoCardItemProps extends TextInputProps {
	label: string
	text: string
	error?: string
	icon:
		| keyof typeof MaterialCommunityIcons.glyphMap
		| keyof typeof MaterialIcons.glyphMap
	renderBottom?: () => React.ReactNode
	/** When set, a check button appears inline when the value differs from this. */
	initialValue?: string
	/** Called when the user taps the inline confirm button. */
	onConfirm?: (value: string) => void
	/** Whether a confirm is in flight (shows a spinner on the button). */
	confirmLoading?: boolean
	/** Whether the current value passes validation; hides the confirm when false. */
	isValid?: boolean
}

export default function EditableInfoCardItem({
	label,
	text,
	error,
	icon,
	renderBottom,
	initialValue,
	onConfirm,
	confirmLoading = false,
	isValid = true,
	...props
}: EditableInfoCardItemProps) {
	const { colors, semantic } = useMaterialTheme()
	const inputRef = useRef<TextInput>(null)

	const hasChanges =
		onConfirm &&
		initialValue !== undefined &&
		text.trim().length > 0 &&
		text !== initialValue &&
		!error &&
		isValid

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
					statusBg={colors.primaryContainer}
				/>
				<View style={styles.inputMetaGroup}>
					<Text style={styles.label}>{label}</Text>
					{props.editable ? (
						<>
							<TextInput
								ref={inputRef}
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

				{/* Inline confirm button */}
				{hasChanges && (
					<Button
						variant="confirm"
						loading={confirmLoading}
						onPress={() => onConfirm?.(text)}
					/>
				)}
			</View>

			{/* Full-width Bottom Container */}
			{renderBottom && (
				<View style={styles.bottomContainer}>{renderBottom()}</View>
			)}
		</View>
	)
}
