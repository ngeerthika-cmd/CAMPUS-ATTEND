import { BrowserMultiFormatReader } from '@zxing/browser';
import jsQR from 'jsqr';

let zxingReader: BrowserMultiFormatReader | null = null;

function getZxingReader(): BrowserMultiFormatReader {
  if (!zxingReader) {
    zxingReader = new BrowserMultiFormatReader();
  }
  return zxingReader;
}

/**
 * Universal decoder that supports both 1D Barcodes (Code 128, Code 39, EAN)
 * and 2D QR Codes from any canvas or image source.
 */
export async function decodeBarcodeOrQr(canvas: HTMLCanvasElement): Promise<string | null> {
  // 1. Native browser BarcodeDetector API (fastest, GPU-accelerated in Chromium)
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const detector = new (window as any).BarcodeDetector({
        formats: [
          'qr_code',
          'code_128',
          'code_39',
          'ean_13',
          'ean_8',
          'upc_a',
          'upc_e',
          'itf',
          'codabar',
          'data_matrix',
        ],
      });
      const barcodes = await detector.detect(canvas);
      if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
        return barcodes[0].rawValue;
      }
    } catch {
      // Continue to next decoder fallback
    }
  }

  // 2. ZXing BrowserMultiFormatReader (universal software decoder)
  try {
    const reader = getZxingReader();
    const result = await reader.decodeFromCanvas(canvas);
    if (result && result.getText()) {
      return result.getText();
    }
  } catch {
    // Continue to next fallback
  }

  // 3. jsQR fallback specifically optimized for QR Codes
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imgData.data, imgData.width, imgData.height, {
        inversionAttempts: 'dontInvert',
      });
      if (code && code.data) {
        return code.data;
      }
    }
  } catch {
    // Failed all
  }

  return null;
}
