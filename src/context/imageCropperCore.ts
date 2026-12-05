import { createContext, useContext } from 'react';
import type { CropPresetId } from '../utils/imageCropper';

export interface ImageCropperContextValue {
  requestCroppedImage: (
    file: File,
    presetId: CropPresetId,
    onValidationError?: (msg: string) => void
  ) => Promise<File | null>;
}

export const ImageCropperContext = createContext<ImageCropperContextValue | null>(null);

export function useImageCropper(): ImageCropperContextValue {
  const ctx = useContext(ImageCropperContext);
  if (!ctx) {
    throw new Error('useImageCropper must be used inside ImageCropperProvider');
  }
  return ctx;
}
