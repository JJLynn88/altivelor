/**
 * Server-side photo upload validation.
 *
 * Validates uploaded images by inspecting actual file signatures (magic bytes)
 * rather than trusting client-supplied MIME types or filename extensions.
 *
 * Supported formats: JPEG, PNG, WebP
 * Maximum file size: 10 MB per photo
 * Maximum photos per upload: 10
 * Maximum total payload: 100 MB
 *
 * Path traversal prevention: filenames are sanitised to alphanumeric + dash/dot
 * and stored under a fixed directory with a random prefix.
 */

/** Magic byte signatures for supported image formats */
const MAGIC_BYTES: Array<{ format: string; bytes: number[]; offset: number }> = [
  // JPEG: FF D8 FF
  { format: 'image/jpeg', bytes: [0xff, 0xd8, 0xff], offset: 0 },
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  { format: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], offset: 0 },
  // WebP: RIFF????WEBP (bytes 0-3 = RIFF, bytes 8-11 = WEBP)
  { format: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 },
];

const WEBP_MARKER = Buffer.from('WEBP');

export interface ValidationResult {
  valid: boolean;
  detectedFormat?: string;
  error?: string;
}

/**
 * Detect image format from raw bytes using magic byte signatures.
 * Returns the detected MIME type or null if unrecognised.
 */
export function detectImageFormat(buffer: Buffer): string | null {
  for (const sig of MAGIC_BYTES) {
    if (buffer.length < sig.offset + sig.bytes.length) continue;
    const slice = buffer.slice(sig.offset, sig.offset + sig.bytes.length);
    const matches = sig.bytes.every((b, i) => slice[i] === b);
    if (matches) {
      // Extra check for WebP: bytes 8-11 must be 'WEBP'
      if (sig.format === 'image/webp') {
        if (buffer.length < 12) return null;
        const webpMarker = buffer.slice(8, 12);
        if (!webpMarker.equals(WEBP_MARKER)) return null;
      }
      return sig.format;
    }
  }
  return null;
}

/**
 * Validate a base64-encoded image upload.
 *
 * @param base64Data  Raw base64 string (no data URI prefix)
 * @param maxBytes    Maximum allowed file size in bytes (default 10 MB)
 */
export function validateBase64Image(
  base64Data: string,
  maxBytes = 10 * 1024 * 1024,
): ValidationResult {
  // Strip data URI prefix if present (should not be, but be defensive)
  const cleanData = base64Data.replace(/^data:[^;]+;base64,/, '');

  // Validate base64 encoding
  if (!/^[A-Za-z0-9+/]+=*$/.test(cleanData)) {
    return { valid: false, error: 'Invalid base64 encoding' };
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(cleanData, 'base64');
  } catch {
    return { valid: false, error: 'Failed to decode base64 data' };
  }

  // Check file size
  if (buffer.length > maxBytes) {
    return {
      valid: false,
      error: `File too large: ${Math.round(buffer.length / 1024 / 1024)}MB exceeds ${Math.round(maxBytes / 1024 / 1024)}MB limit`,
    };
  }

  // Minimum size sanity check (smallest valid JPEG is ~100 bytes)
  if (buffer.length < 100) {
    return { valid: false, error: 'File too small to be a valid image' };
  }

  // Detect format from magic bytes
  const detectedFormat = detectImageFormat(buffer);
  if (!detectedFormat) {
    return {
      valid: false,
      error: 'Unsupported file type. Only JPEG, PNG, and WebP images are accepted.',
    };
  }

  return { valid: true, detectedFormat };
}

/**
 * Sanitise a filename to prevent path traversal and injection.
 * Returns a safe filename with only alphanumeric characters, hyphens, and dots.
 * The extension is derived from the detected format, not the client-supplied name.
 */
export function sanitiseFilename(
  originalName: string,
  detectedFormat: string,
  randomPrefix: string,
): string {
  // Map MIME type to extension
  const extMap: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const ext = extMap[detectedFormat] ?? '.jpg';

  // Strip path components and sanitise
  const basename = originalName
    .replace(/.*[/\\]/, '') // remove path separators
    .replace(/[^a-zA-Z0-9-_.]/g, '-') // replace unsafe chars
    .replace(/\.+/g, '.') // collapse multiple dots
    .replace(/^\./, '') // no leading dot
    .substring(0, 50); // truncate

  const safeName = basename.replace(/\.[^.]*$/, '') || 'photo';
  return `${randomPrefix}-${safeName}${ext}`;
}
