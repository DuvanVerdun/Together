/** Tests run at UTC-3, where Together is used, so days match on every machine. */
module.exports = () => {
  process.env.TZ = 'Etc/GMT+3'
}
