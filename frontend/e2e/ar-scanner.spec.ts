import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

test.use({ launchOptions: { firefoxUserPrefs: {
  'media.navigator.streams.fake': true,
  'media.navigator.permission.disabled': true,
} } });

test('the shipped scanner loads a genuine MindAR artifact under production CSP', async ({ browserName, page }) => {
  // Reuse the committed spike artifact. Only the camera is substituted.
  const artifact = await readFile(resolve(__dirname, '../../spikes/ar/artifacts/ar-c9a3a21cc733aafb9c70662428608a28229ede3adbb6fa9a15f29c68d67b33d3.mind'));
  if (browserName !== 'firefox') await page.addInitScript(() => {
    if (location.pathname !== '/ar-runtime/index.html') return;
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const context = canvas.getContext('2d')!;
      const stream = canvas.captureStream(10);
      const track = stream.getVideoTracks()[0];
      let frame = 0;
      // Firefox and WebKit can wait for a frame drawn after capture starts.
      const timer = window.setInterval(() => {
        if (track.readyState === 'ended') { window.clearInterval(timer); return; }
        context.fillStyle = frame++ % 2 ? '#445566' : '#556677';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }, 100);
      return stream;
    } } });
  });
  await page.goto('/foundation/public');
  const cameraFixtureSupported = await page.evaluate((usesNativeFakeCamera) => {
    const camera = usesNativeFakeCamera ? navigator.mediaDevices?.getUserMedia : HTMLCanvasElement.prototype.captureStream;
    return typeof camera === 'function' &&
      Boolean(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'));
  }, browserName === 'firefox');
  test.skip(!cameraFixtureSupported, 'This headless browser lacks camera fixture support or WebGL.');
  const headers = page.waitForResponse(response => new URL(response.url()).pathname === '/ar-runtime/index.html');
  const result = await page.evaluate(async (base64) => {
    const artifact = Uint8Array.from(atob(base64), character => character.charCodeAt(0)).buffer;
    const frame = document.createElement('iframe');
    frame.src = '/ar-runtime/index.html';
    frame.allow = 'camera';
    frame.style.cssText = 'position:fixed;top:0;left:0;width:320px;height:240px;z-index:1000';
    try {
      return await new Promise<{ type: string; kind?: string; transferred: boolean; videoState?: number }>(resolve => {
        const finish = (type: string, kind?: string) => {
          window.clearTimeout(timeout);
          window.removeEventListener('message', onMessage);
          resolve({ type, kind, transferred: artifact.byteLength === 0,
            videoState: frame.contentDocument?.querySelector('video')?.readyState });
        };
        const onMessage = (event: MessageEvent) => {
          if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.scope !== 'lumical-owner-ar') return;
          if (event.data.type === 'ready') {
            frame.contentWindow!.postMessage({ scope: 'lumical-owner-ar', type: 'start', artifact, locale: 'en', camera: 'Test camera' }, location.origin, [artifact]);
          } else if (event.data.type === 'scanning' || event.data.type === 'error') finish(event.data.type, event.data.kind);
        };
        const timeout = window.setTimeout(() => finish('timeout'), 15000);
        window.addEventListener('message', onMessage);
        document.body.append(frame);
      });
    } finally {
      frame.contentWindow?.postMessage({ scope: 'lumical-owner-ar', type: 'stop' }, location.origin);
      frame.remove();
    }
  }, artifact.toString('base64'));
  expect((await headers).headers()['content-security-policy']).toContain("connect-src 'self' https://api.cloudinary.com;");
  expect(result).toMatchObject({ type: 'scanning', kind: undefined, transferred: true });
});
