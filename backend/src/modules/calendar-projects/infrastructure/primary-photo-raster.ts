import sharp from 'sharp';
import { PRIMARY_PHOTO_MAX_WIDTH, PRIMARY_PHOTO_MIN_HEIGHT } from '../domain/primary-photo';

export async function renderPrimaryPhoto(source: Uint8Array, aspect: 1 | 2) {
  try {
    const input = sharp(source, { limitInputPixels: 40_000_000 });
    const { autoOrient } = await input.metadata();
    const height = Math.min(autoOrient.height, Math.floor(autoOrient.width / aspect), PRIMARY_PHOTO_MAX_WIDTH / aspect);
    if (height < PRIMARY_PHOTO_MIN_HEIGHT) return null;
    return await input.autoOrient()
      .resize(height * aspect, height, { fit: 'cover', position: 'centre', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
}
