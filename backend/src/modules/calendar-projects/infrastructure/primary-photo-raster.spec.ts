import sharp from 'sharp';
import { primaryPhotoAspect } from '../domain/primary-photo';
import { renderPrimaryPhoto } from './primary-photo-raster';

it('clips an asymmetric photo to the centered 2:1 and 1:1 slots', async () => {
  const width = 240;
  const height = 160;
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = x < 30 || x >= 210 ? [0, 0, 255] : y < 15 || y >= 145 ? [0, 255, 0] : [255, 0, 0];
      pixels.set(color, (y * width + x) * 3);
    }
  }
  const source = await sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
  const wide = (await renderPrimaryPhoto(source, primaryPhotoAspect('PHOTO_FOCUS')))!;
  const square = (await renderPrimaryPhoto(source, primaryPhotoAspect('COLLAGE')))!;
  expect(wide.info).toMatchObject({ width: 240, height: 120, channels: 4 });
  expect(square.info).toMatchObject({ width: 160, height: 160, channels: 4 });
  expect([...wide.data.subarray(0, 4)]).toEqual([0, 0, 255, 255]);
  expect([...wide.data.subarray(120 * 4, 121 * 4)]).toEqual([255, 0, 0, 255]);
  expect([...square.data.subarray(0, 4)]).toEqual([0, 255, 0, 255]);
});

it('uses EXIF orientation before choosing crop dimensions', async () => {
  const input = await sharp({ create: { width: 200, height: 140, channels: 3, background: 'red' } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const raster = await renderPrimaryPhoto(input, 2);
  expect(raster?.info).toMatchObject({ width: 140, height: 70 });
});
