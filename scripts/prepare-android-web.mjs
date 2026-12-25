import { cp, copyFile, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const distDir = resolve('dist');
const androidWebDir = resolve('android-web');

await mkdir(distDir, { recursive: true });
await rm(androidWebDir, { recursive: true, force: true });
await cp(distDir, androidWebDir, { recursive: true });
await copyFile(resolve(distDir, 'pos.html'), resolve(androidWebDir, 'index.html'));
