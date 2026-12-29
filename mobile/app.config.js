const fs = require('node:fs')
const path = require('node:path')

const FIREBASE = './google-services.json'

/** Adds the Firebase file once it exists, so the app also builds without push notifications. */
module.exports = ({ config }) =>
  fs.existsSync(path.join(__dirname, FIREBASE))
    ? { ...config, android: { ...config.android, googleServicesFile: FIREBASE } }
    : config
