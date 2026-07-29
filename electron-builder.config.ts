import type { Configuration } from 'electron-builder'

const config: Configuration = {
  appId: 'com.electron-fundamental.app',
  productName: 'Electron Fundamental',
  directories: {
    output: 'release',
  },
  files: ['dist/**/*', 'dist-electron/**/*'],
  asar: true,
  win: {
    target: ['nsis'],
  },
  mac: {
    target: ['dmg'],
    category: 'public.app-category.utilities',
  },
  linux: {
    target: ['AppImage', 'deb'],
  },
}

export default config
