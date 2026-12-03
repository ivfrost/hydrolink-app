import { useEffect, useState } from 'react'
import { ActivityIndicator, TouchableOpacity, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import Toast from 'react-native-toast-message'

import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter'
import { Ionicons } from '@expo/vector-icons'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { PortalProvider } from '@gorhom/portal'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { fetchAuthSession } from 'aws-amplify/auth'
import { useFonts } from 'expo-font'
import {
	Stack,
	useGlobalSearchParams,
	useRouter,
	useSegments,
} from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'

import { LinkAreaSheetProvider } from '@/components/areas/LinkAreaSheetProvider'
import { toastConfig } from '@/components/ui/AppToast'
import { MqttProvider } from '@/context/MqttContext'
import { NetworkProvider } from '@/context/NetworkContext'
import '@/global.css'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { asyncStoragePersister, queryClient } from '@/queries/queryClient'
import '@/services/amplify'

export const unstable_settings = {
	initialRouteName: '(tabs)',
}

// The phone is often on the setup AP with no internet. A token refresh there
// can hang forever; treat a slow check as signed out so the UI moves on.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error('auth timeout')), ms)
		promise.then(
			(value) => {
				clearTimeout(timer)
				resolve(value)
			},
			(error) => {
				clearTimeout(timer)
				reject(error)
			},
		)
	})
}

export default function RootLayout() {
	return <AppContent />
}

function AppContent() {
	const { mode, colors, vars: themeVars } = useMaterialTheme()
	const router = useRouter()
	const segments = useSegments()
	const { scanned } = useGlobalSearchParams<{ scanned?: string }>()
	const [authChecked, setAuthChecked] = useState(false)
	const [authenticated, setAuthenticated] = useState(false)
	const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium })
	const isTabsRoute = segments[0] === '(tabs)'
	const isOnboardingLink =
		segments[0] === 'onboarding' && segments[1] === 'onboarding4'
	const raisedBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	useEffect(() => {
		SystemUI.setBackgroundColorAsync(colors.background)
	}, [colors.background])

	useEffect(() => {
		let cancelled = false

		const checkAuth = async () => {
			let isAuthenticated = false
			try {
				const { tokens } = await withTimeout(fetchAuthSession(), 4000)
				isAuthenticated = Boolean(tokens?.idToken)
			} catch {
				isAuthenticated = false
			}

			if (cancelled) return

			setAuthenticated(isAuthenticated)
			setAuthChecked(true)
			if (isAuthenticated) return

			if (isTabsRoute) {
				router.replace(
					scanned
						? { pathname: '/(auth)/signin', params: { scanned } }
						: '/onboarding/onboarding2',
				)
			} else if (isOnboardingLink && scanned) {
				// The link opened the app while signed out. Keep the code for
				// after sign-in instead of spinning on the link screen.
				router.replace({
					pathname: '/(auth)/signin',
					params: { scanned },
				})
			}
		}

		void checkAuth()
		return () => {
			cancelled = true
		}
	}, [isTabsRoute, isOnboardingLink, scanned, router])

	// Hold the screen while a signed-out user is being sent to sign in, so the
	// areas empty state never flashes first.
	const waitingForAuthRedirect =
		!authenticated &&
		(isTabsRoute || (isOnboardingLink && scanned !== undefined))

	if (!authChecked || !fontsLoaded) {
		return (
			<View
				className="flex-1 items-center justify-center"
				style={{ backgroundColor: colors.background }}
			>
				<ActivityIndicator size="large" color={colors.onBackground} />
			</View>
		)
	}

	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<View style={[themeVars, { flex: 1 }]}>
				<PersistQueryClientProvider
					client={queryClient}
					persistOptions={{
						persister: asyncStoragePersister,
						// Don't persist account-scoped data (linked devices, profile,
						// schedules) to AsyncStorage (stale data).
						// In-memory caching is unaffected.
						dehydrateOptions: {
							shouldDehydrateQuery: (query) =>
								query.queryKey[0] !== 'areas' &&
								query.queryKey[0] !== 'profile' &&
								query.queryKey[0] !== 'schedules',
						},
					}}
				>
					<BottomSheetModalProvider>
						<NetworkProvider>
							<MqttProvider>
								<PortalProvider>
									<LinkAreaSheetProvider>
										<KeyboardProvider>
											<Stack
												screenOptions={{
													contentStyle: {
														backgroundColor: colors.background,
													},
													headerStyle: {
														backgroundColor: raisedBackground,
													},
													headerTintColor: colors.onBackground,
													headerShown: false,
													statusBarStyle:
														mode === 'dark' ? 'light' : 'dark',
												}}
											>
												<Stack.Screen
													name="(tabs)"
													options={{ headerShown: false, animation: 'fade' }}
												/>
												<Stack.Screen
													name="onboarding"
													options={{ headerShown: false }}
												/>
												<Stack.Screen
													name="(auth)/signin"
													options={{
														headerBackVisible: false,
														contentStyle: {
															backgroundColor: raisedBackground,
														},
														headerShown: true,
														headerShadowVisible: false,
														animation: 'slide_from_bottom',
														headerTitle: '',
														headerRight: () => (
															<TouchableOpacity
																hitSlop={40}
																accessibilityRole="button"
																accessibilityLabel={t('ui.close')}
																onPress={() => router.back()}
															>
																<Ionicons
																	name="close"
																	size={22}
																	color={colors.onBackground}
																/>
															</TouchableOpacity>
														),
													}}
												/>
												<Stack.Screen
													name="(auth)/register"
													options={{
														headerBackVisible: false,
														contentStyle: {
															backgroundColor: raisedBackground,
														},
														headerShown: true,
														headerShadowVisible: false,
														animation: 'slide_from_bottom',
														headerTitle: '',
														headerRight: () => (
															<TouchableOpacity
																hitSlop={40}
																accessibilityRole="button"
																accessibilityLabel={t('ui.close')}
																onPress={() => router.back()}
															>
																<Ionicons
																	name="close"
																	size={22}
																	color={colors.onBackground}
																/>
															</TouchableOpacity>
														),
													}}
												/>
											</Stack>
											<Toast config={toastConfig} position="bottom" />
											<StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
										</KeyboardProvider>
									</LinkAreaSheetProvider>
								</PortalProvider>
							</MqttProvider>
						</NetworkProvider>
					</BottomSheetModalProvider>
				</PersistQueryClientProvider>

				{/* Cover the tabs while a signed-out user is sent to sign in. The
				    navigator stays mounted so the redirect can run. */}
				{waitingForAuthRedirect ? (
					<View
						style={{
							position: 'absolute',
							top: 0,
							left: 0,
							right: 0,
							bottom: 0,
							zIndex: 50,
							alignItems: 'center',
							justifyContent: 'center',
							backgroundColor: colors.background,
						}}
					>
						<ActivityIndicator size="large" color={colors.onBackground} />
					</View>
				) : null}
			</View>
		</GestureHandlerRootView>
	)
}
