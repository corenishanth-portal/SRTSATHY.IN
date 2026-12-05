import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import {
  CROP_PRESETS,
  validateFileForPreset,
  type CropPreset,
  type CropPresetId
} from '../utils/imageCropper';
import { FixedAspectCropModal } from '../components/FixedAspectCropModal';

interface ImageCropperContextValue {
  requestCroppedImage: (
    file: File,
    presetId: CropPresetId,
    onValidationError?: (msg: string) => void
  ) => Promise<File | null>;
}

const ImageCropperContext = createContext<ImageCropperContextValue | null>(null);

interface PendingCropRequest {
  file: File;
  preset: CropPreset;
  resolve: (croppedFile: File | null) => void;
}

export const ImageCropperProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pending, setPending] = useState<PendingCropRequest | null>(null);
  const pendingRef = useRef<PendingCropRequest | null>(null);

  const requestCroppedImage = useCallback(
    (
      file: File,
      presetId: CropPresetId,
      onValidationError?: (msg: string) => void
    ): Promise<File | null> => {
      const preset = CROP_PRESETS[presetId];
      const err = validateFileForPreset(file, preset);
      if (err) {
        onValidationError?.(err);
        return Promise.resolve(null);
      }

      // Cancel any superseded pending request cleanly
      if (pendingRef.current) {
        pendingRef.current.resolve(null);
      }

      return new Promise<File | null>((resolve) => {
        const req: PendingCropRequest = { file, preset, resolve };
        pendingRef.current = req;
        setPending(req);
      });
    },
    []
  );

  const handleCancel = useCallback(() => {
    if (pendingRef.current) {
      pendingRef.current.resolve(null);
      pendingRef.current = null;
    }
    setPending(null);
  }, []);

  const handleConfirm = useCallback((croppedFile: File) => {
    if (pendingRef.current) {
      pendingRef.current.resolve(croppedFile);
      pendingRef.current = null;
    }
    setPending(null);
  }, []);

  return (
    <ImageCropperContext.Provider value={{ requestCroppedImage }}>
      {children}
      {pending && (
        <FixedAspectCropModal
          file={pending.file}
          preset={pending.preset}
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      )}
    </ImageCropperContext.Provider>
  );
};

export function useImageCropper(): ImageCropperContextValue {
  const ctx = useContext(ImageCropperContext);
  if (!ctx) {
    throw new Error('useImageCropper must be used inside ImageCropperProvider');
  }
  return ctx;
}
