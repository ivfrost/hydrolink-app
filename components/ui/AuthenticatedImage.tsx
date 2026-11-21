import { useEffect, useState } from 'react'

import { fetchAuthSession } from 'aws-amplify/auth'
import { File, Paths } from 'expo-file-system'
import { Image, type ImageProps } from 'expo-image'
import { fetch as expoFetch } from 'expo/fetch'

import { API_BASE_URL } from '@/constants'
import toStorageImageUrl from '@/utils/toStorageImageUrl'

interface AuthenticatedImageProps extends Omit<ImageProps, 'source'> {
	uri?: string | null
	onError?: (event: { error: string }) => void
}

const apiRoot = API_BASE_URL?.replace(/\/+$/, '')

function hashUri(value: string) {
	let hash = 0
	for (let index = 0; index < value.length; index += 1) {
		hash = (hash * 31 + value.charCodeAt(index)) | 0
	}
	return (hash >>> 0).toString(36)
}

function cacheNameFor(uri: string) {
	const path = uri.split('?')[0]
	const extension = path.match(/\.(png|jpe?g|webp|gif)$/i)?.[0] ?? '.img'
	return `hydrolink-${hashUri(uri)}${extension}`
}

/**
 * Renders images that may come from the authenticated storage endpoint.
 * The API requires a bearer token, which a plain <Image> request cannot send,
 * so those files are downloaded once into the cache and rendered from disk.
 */
export default function AuthenticatedImage({
	uri,
	onError,
	...props
}: AuthenticatedImageProps) {
	const normalized = toStorageImageUrl(uri)
	const needsAuth = Boolean(
		apiRoot && normalized?.startsWith(`${apiRoot}/storage/`),
	)
	const [loaded, setLoaded] = useState<{
		uri: string
		localUri: string
	} | null>(null)

	useEffect(() => {
		if (!normalized || !needsAuth) return

		let cancelled = false

		const download = async () => {
			const file = new File(Paths.cache, cacheNameFor(normalized))

			if (!file.exists) {
				const { tokens } = await fetchAuthSession()
				const token = tokens?.idToken?.toString()
				const response = await expoFetch(normalized, {
					headers: token ? { Authorization: `Bearer ${token}` } : undefined,
				})

				if (!response.ok) {
					throw new Error(`HTTP ${response.status}`)
				}

				file.write(new Uint8Array(await response.arrayBuffer()))
			}

			if (!cancelled) {
				setLoaded({ uri: normalized, localUri: file.uri })
			}
		}

		download().catch((error: Error) => {
			console.log('Failed to load image:', normalized, error.message)
			if (!cancelled) {
				onError?.({ error: error.message })
			}
		})

		return () => {
			cancelled = true
		}
		// onError is diagnostic only; re-running on its identity would refetch.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [normalized, needsAuth])

	const localUri = !needsAuth
		? normalized
		: loaded && loaded.uri === normalized
			? loaded.localUri
			: undefined

	return localUri ? <Image source={localUri} {...props} /> : null
}
