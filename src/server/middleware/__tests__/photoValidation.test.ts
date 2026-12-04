/**
 * Tests for photoValidation.ts
 * Covers: magic byte detection, base64 validation, filename sanitisation,
 * file size limits, path traversal prevention
 */
import { describe, it, expect } from 'vitest';
import { detectImageFormat, validateBase64Image, sanitiseFilename } from '../photoValidation';

// ─── Magic byte helpers ───────────────────────────────────────────────────────

/** Minimal valid JPEG (FF D8 FF E0 + padding) */
function makeJpegBuffer(): Buffer {
  const buf = Buffer.alloc(200);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  return buf;
}

/** Minimal valid PNG (89 50 4E 47 0D 0A 1A 0A + padding) */
function makePngBuffer(): Buffer {
  const buf = Buffer.alloc(200);
  buf[0] = 0x89;
  buf[1] = 0x50;
  buf[2] = 0x4e;
  buf[3] = 0x47;
  buf[4] = 0x0d;
  buf[5] = 0x0a;
  buf[6] = 0x1a;
  buf[7] = 0x0a;
  return buf;
}

/** Minimal valid WebP (RIFF????WEBP + padding) */
function makeWebpBuffer(): Buffer {
  const buf = Buffer.alloc(200);
  // RIFF
  buf[0] = 0x52; buf[1] = 0x49; buf[2] = 0x46; buf[3] = 0x46;
  // File size (4 bytes, little-endian — value doesn't matter for detection)
  buf[4] = 0x00; buf[5] = 0x00; buf[6] = 0x00; buf[7] = 0x00;
  // WEBP
  buf[8] = 0x57; buf[9] = 0x45; buf[10] = 0x42; buf[11] = 0x50;
  return buf;
}

// ─── detectImageFormat ────────────────────────────────────────────────────────

describe('detectImageFormat', () => {
  it('detects JPEG from magic bytes', () => {
    expect(detectImageFormat(makeJpegBuffer())).toBe('image/jpeg');
  });

  it('detects PNG from magic bytes', () => {
    expect(detectImageFormat(makePngBuffer())).toBe('image/png');
  });

  it('detects WebP from magic bytes', () => {
    expect(detectImageFormat(makeWebpBuffer())).toBe('image/webp');
  });

  it('returns null for random bytes', () => {
    const buf = Buffer.from('this is not an image at all');
    expect(detectImageFormat(buf)).toBeNull();
  });

  it('returns null for empty buffer', () => {
    expect(detectImageFormat(Buffer.alloc(0))).toBeNull();
  });

  it('returns null for buffer that is too short', () => {
    expect(detectImageFormat(Buffer.from([0xff, 0xd8]))).toBeNull();
  });

  it('returns null for RIFF without WEBP marker', () => {
    const buf = Buffer.alloc(200);
    buf[0] = 0x52; buf[1] = 0x49; buf[2] = 0x46; buf[3] = 0x46;
    // No WEBP at bytes 8-11
    buf[8] = 0x41; buf[9] = 0x56; buf[10] = 0x49; buf[11] = 0x20; // AVI instead
    expect(detectImageFormat(buf)).toBeNull();
  });
});

// ─── validateBase64Image ──────────────────────────────────────────────────────

describe('validateBase64Image', () => {
  it('accepts a valid JPEG base64 string', () => {
    const b64 = makeJpegBuffer().toString('base64');
    const result = validateBase64Image(b64);
    expect(result.valid).toBe(true);
    expect(result.detectedFormat).toBe('image/jpeg');
  });

  it('accepts a valid PNG base64 string', () => {
    const b64 = makePngBuffer().toString('base64');
    const result = validateBase64Image(b64);
    expect(result.valid).toBe(true);
    expect(result.detectedFormat).toBe('image/png');
  });

  it('accepts a valid WebP base64 string', () => {
    const b64 = makeWebpBuffer().toString('base64');
    const result = validateBase64Image(b64);
    expect(result.valid).toBe(true);
    expect(result.detectedFormat).toBe('image/webp');
  });

  it('rejects invalid base64 encoding', () => {
    const result = validateBase64Image('not-valid-base64!!!');
    expect(result.valid).toBe(false);
  });

  it('rejects a file that exceeds the size limit', () => {
    const bigBuf = Buffer.alloc(200);
    bigBuf[0] = 0xff; bigBuf[1] = 0xd8; bigBuf[2] = 0xff; // JPEG header
    const b64 = bigBuf.toString('base64');
    // Set a tiny limit of 50 bytes
    const result = validateBase64Image(b64, 50);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('large');
  });

  it('rejects a file that is too small', () => {
    const tinyBuf = Buffer.from([0xff, 0xd8, 0xff]);
    const b64 = tinyBuf.toString('base64');
    const result = validateBase64Image(b64);
    expect(result.valid).toBe(false);
  });

  it('rejects an unrecognised file type (PDF header)', () => {
    // PDF magic bytes: %PDF
    const pdfBuf = Buffer.alloc(200);
    pdfBuf[0] = 0x25; pdfBuf[1] = 0x50; pdfBuf[2] = 0x44; pdfBuf[3] = 0x46;
    const b64 = pdfBuf.toString('base64');
    const result = validateBase64Image(b64);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Unsupported');
  });

  it('strips data URI prefix before validating', () => {
    const b64 = makeJpegBuffer().toString('base64');
    const dataUri = `data:image/jpeg;base64,${b64}`;
    const result = validateBase64Image(dataUri);
    expect(result.valid).toBe(true);
    expect(result.detectedFormat).toBe('image/jpeg');
  });
});

// ─── sanitiseFilename ─────────────────────────────────────────────────────────

describe('sanitiseFilename', () => {
  it('uses detected format extension, not client-supplied extension', () => {
    const name = sanitiseFilename('photo.exe', 'image/jpeg', 'abc123');
    expect(name.endsWith('.jpg')).toBe(true);
    expect(name).not.toContain('.exe');
  });

  it('uses .png extension for PNG format', () => {
    const name = sanitiseFilename('image.png', 'image/png', 'abc123');
    expect(name.endsWith('.png')).toBe(true);
  });

  it('uses .webp extension for WebP format', () => {
    const name = sanitiseFilename('photo.webp', 'image/webp', 'abc123');
    expect(name.endsWith('.webp')).toBe(true);
  });

  it('removes path separators from filename', () => {
    const name = sanitiseFilename('../../../etc/passwd', 'image/jpeg', 'abc123');
    expect(name).not.toContain('/');
    expect(name).not.toContain('..');
  });

  it('removes path separators (Windows style)', () => {
    const name = sanitiseFilename('..\\..\\windows\\system32\\cmd.exe', 'image/jpeg', 'abc123');
    expect(name).not.toContain('\\');
  });

  it('includes the random prefix', () => {
    const name = sanitiseFilename('photo.jpg', 'image/jpeg', 'myprefix');
    expect(name).toContain('myprefix');
  });

  it('handles empty filename gracefully', () => {
    const name = sanitiseFilename('', 'image/jpeg', 'abc123');
    expect(name.endsWith('.jpg')).toBe(true);
    expect(name.length).toBeGreaterThan(0);
  });

  it('truncates very long filenames', () => {
    const longName = 'a'.repeat(200) + '.jpg';
    const name = sanitiseFilename(longName, 'image/jpeg', 'abc123');
    // Should not be excessively long
    expect(name.length).toBeLessThan(300);
  });
});
