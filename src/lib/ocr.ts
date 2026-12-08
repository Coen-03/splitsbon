// Tekstherkenning op het toestel met Google ML Kit (gratis, offline, foto verlaat de telefoon niet).
// Werkt NIET in Expo Go: daar zit deze native module niet in. Dan valt de app terug op
// handmatig invoeren of bontekst plakken.

import { linesToRows, type OcrLine } from './rows.ts';

export class OcrUnavailableError extends Error {}

export async function recognizeReceipt(imageUri: string): Promise<string> {
  let TextRecognition: typeof import('@react-native-ml-kit/text-recognition').default;
  try {
    TextRecognition = require('@react-native-ml-kit/text-recognition').default;
  } catch {
    throw new OcrUnavailableError('OCR-module niet beschikbaar');
  }
  let result;
  try {
    result = await TextRecognition.recognize(imageUri);
  } catch (e) {
    const msg = String(e);
    if (/linked|Expo managed|Cannot read/i.test(msg)) throw new OcrUnavailableError(msg);
    throw e;
  }
  const lines: OcrLine[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      if (!line.frame) continue;
      lines.push({
        text: line.text,
        top: line.frame.top,
        left: line.frame.left,
        height: line.frame.height,
        corners: line.cornerPoints,
      });
    }
  }
  return lines.length ? linesToRows(lines).join('\n') : result.text;
}
