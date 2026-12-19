const {app, safeStorage} = require('electron')
const {sessionVault} = require('../../src/plex-session')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const dir = process.env.WTNG_TEMP_PROFILE
assert(dir && dir.includes('/wtng-session-'))
app.setPath('userData', dir)
app.setName('WebTools-NG')
app.whenReady().then(async () => {
  const vault = sessionVault(dir, safeStorage)
  console.log('Backend',safeStorage.getSelectedStorageBackend(),await safeStorage.isAsyncEncryptionAvailable())
  const sample = 'synthetic-plex-test'
  if (process.argv.includes('write')) {
    assert.equal(await vault.read(),null)
    await vault.save(sample)
    const path = dir + '/plex-session.bin'
    assert(!fs.readFileSync(path).includes(sample))
    assert.equal(fs.statSync(path).mode & 0o777,0o600)
    console.log('Encrypted save passed')
  } else {
    assert.equal(await vault.read(),sample)
    await vault.clear()
    assert.equal(await vault.read(),null)
    console.log('Restore and removal passed')
  }
  app.exit(0)
}).catch(e=>{console.error(e.message);app.exit(1)})
