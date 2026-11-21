import { API_BASE_URL } from './resolveImageUrl'

const apiRoot = API_BASE_URL?.replace(/\/+$/, '')

/**
 * MinIO signs URLs against its own endpoint, which in local development is
 * `localhost:9000` — unreachable from the phone and unusable once the host is
 * rewritten (SigV4 signs the host header). Convert those into the authenticated
 * storage endpoint instead.
 */
export default function toStorageImageUrl(
	url: string | undefined | null,
): string | undefined {
	if (!url) return undefined
	if (url.includes('/storage/files?')) return url

	try {
		const parsed = new URL(url)
		const isLocalMinio =
			parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'

		if (isLocalMinio && apiRoot) {
			// http://localhost:9000/<bucket>/<objectKey>?... -> <objectKey>
			const segments = parsed.pathname.split('/').filter(Boolean)
			const objectKey = segments.slice(1).join('/')
			if (objectKey) {
				return `${apiRoot}/storage/files?key=${encodeURIComponent(objectKey)}`
			}
		}
	} catch {
		// Not an absolute URL — leave it alone (file://, data:, etc.).
	}

	return url
}
