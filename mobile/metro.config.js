const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const SHARED = path.resolve(__dirname, '../src')
const config = getDefaultConfig(__dirname)

config.watchFolders = [...config.watchFolders, SHARED]

/** Shared code uses the packages of this app. Two copies of React would break its hooks. */
config.resolver.resolveRequest = (context, name, platform) => {
  const fromShared = context.originModulePath.startsWith(SHARED + path.sep)
  const isPackage = !name.startsWith('.') && !path.isAbsolute(name)
  const origin =
    fromShared && isPackage ? path.join(__dirname, 'App.tsx') : context.originModulePath
  return context.resolveRequest({ ...context, originModulePath: origin }, name, platform)
}

module.exports = config
