// Exercise the built UI with a disposable profile, never the user's account.
const {app} = require('electron')
const path = require('node:path')
const fs = require('node:fs')
process.chdir(path.resolve(__dirname, '../..'))
const temp = fs.mkdtempSync(path.join(app.getPath('temp'), 'wtng-smoke-'))
app.setPath('userData',temp)
app.setName('WebTools-NG')
app.on('quit',()=>fs.rmSync(temp,{recursive:true,force:true}))
app.on('browser-window-created',(_,win)=>{
  win.webContents.on('console-message',(d)=>{
    if(d.level === 'error' || d.level === 'warning') console.error('UI error', d.message.slice(0,200),d.lineNumber)
  })
  win.webContents.once('did-finish-load', async ()=>{
    await new Promise(resolve => setTimeout(resolve, 750))
    const result = await win.webContents.executeJavaScript(`({
      login: !!document.querySelector('#login-container input[type=password]'),
      controls: document.querySelectorAll('input').length,
      title: document.title,
      width: document.querySelector('#login-container')?.clientWidth,
      text: document.body.innerText.slice(0,120)
    })`)
    console.log('Smoke result',JSON.stringify(result))
    try { await require('./dashboard-smoke.cjs')(win.webContents) } catch (error) { console.error('Dashboard failed',error.message); app.exit(1); return }
    app.exit(result.login && result.width ? 0 : 1)
  })
})
setTimeout(()=>app.exit(2),15000)
require('../../dist_electron-linux/app/background.js')
