/// <reference types="node" />

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vite-plus/test';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

test('swiftpmConfig name matches the Package.swift product', () => {
  const { swiftpmConfig } = JSON.parse(read('package.json')) as {
    swiftpmConfig: { name: string };
  };

  expect(read('Package.swift')).toContain(`.library(name: "${swiftpmConfig.name}"`);
});
