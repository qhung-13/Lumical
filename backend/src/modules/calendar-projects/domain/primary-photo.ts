import type { ProjectLayoutType } from './project';

export const PRIMARY_PHOTO_MIN_HEIGHT = 64;
export const PRIMARY_PHOTO_MAX_WIDTH = 1024;

export function primaryPhotoAspect(layout: ProjectLayoutType): 1 | 2 {
  return layout === 'PHOTO_FOCUS' ? 2 : 1;
}

export function validPrimaryPhotoRaster(width: unknown, height: unknown, aspect: 1 | 2): boolean {
  return typeof width === 'number' && typeof height === 'number' &&
    Number.isInteger(height) && height >= PRIMARY_PHOTO_MIN_HEIGHT &&
    width === height * aspect && width <= PRIMARY_PHOTO_MAX_WIDTH;
}
