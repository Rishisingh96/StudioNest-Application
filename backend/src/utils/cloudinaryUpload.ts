import fs from 'fs';
import { Readable } from 'stream';
import cloudinary from '../config/cloudinary';
import { env } from '../config/env';

export interface CloudUploadResult {
  secureUrl: string;
  publicId: string;
}

export const isCloudinaryConfigured = (): boolean => {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
};

export const uploadBufferToCloudinary = (
  buffer: Buffer,
  folder: string,
  resourceType: 'image' | 'raw' | 'auto' = 'auto',
  originalName?: string
): Promise<CloudUploadResult | null> => {
  if (!isCloudinaryConfigured()) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `studionest/${folder}`,
        resource_type: resourceType,
        use_filename: Boolean(originalName),
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          console.warn('[Cloudinary] Buffer upload failed:', error?.message || 'Unknown error');
          resolve(null);
          return;
        }
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    Readable.from(buffer).pipe(uploadStream);
  });
};

export const uploadFileToCloudinary = async (
  filePath: string,
  folder: string
): Promise<CloudUploadResult | null> => {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: `studionest/${folder}`,
      resource_type: 'auto',
    });
    return {
      secureUrl: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    console.warn('[Cloudinary] File upload failed:', error instanceof Error ? error.message : error);
    return null;
  } finally {
    await fs.promises.unlink(filePath).catch(() => {});
  }
};
