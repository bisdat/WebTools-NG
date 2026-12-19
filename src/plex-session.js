const fs = require('fs').promises
const path = require('path')

// Only the Electron main process handles the encrypted file.
function sessionVault(directory, storage) {
  const file = path.join(directory, 'plex-session.bin')
  async function available() {
    if (process.platform === 'linux' &&
        !['kwallet', 'kwallet5', 'kwallet6', 'gnome_libsecret'].includes(storage.getSelectedStorageBackend())) return false
    return storage.isAsyncEncryptionAvailable()
  }
  async function clear() {
    await fs.rm(file, {force:true})
  }
  async function save(token) {
    if (typeof token !== 'string' || !token || !(await available())) throw Error('No secure storage')
    const encrypted = await storage.encryptStringAsync(token)
    const tmp = file + '.' + require('crypto').randomUUID()
    try {
      await fs.writeFile(tmp, encrypted, {mode:0o600, flag:'wx'})
      await fs.rename(tmp, file)
    } finally {
      await fs.rm(tmp, {force:true})
    }
  }
  async function read() {
    const buf = await fs.readFile(file).catch(e => {
      if (e.code !== 'ENOENT') throw e
    })
    if (!buf) return null
    if (!(await available())) throw Error('No secure storage')
    const {result, shouldReEncrypt} = await storage.decryptStringAsync(buf)
    if (shouldReEncrypt) await save(result)
    return result
  }
  return {save, read, clear}
}
module.exports = {sessionVault}
