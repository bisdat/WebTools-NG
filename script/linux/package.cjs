const path = require('node:path')
const { build, Platform } = require('electron-builder')
const projectDir = path.resolve(__dirname,'../..')
const output = path.join(projectDir, 'dist_electron-linux')
build({
  projectDir: __dirname,
  targets: Platform.LINUX.createTarget('AppImage'),
  publish: 'never',
  config: {
    appId: 'com.webtools.webtools-ng',
    electronVersion: require('electron/package.json').version,
    electronDist: path.join(__dirname,'node_modules/electron/dist'),
    directories: {app: path.join(output,'app'), output},
    npmRebuild: false,
    extraResources: [{from:path.join(projectDir,'public/locales'),to:'webtools-locales',filter:['*.json']}],
    linux: {syncDesktopName:true,category:'Utility',icon:path.join(projectDir,'src/assets/plex-app-icon.png')},
    artifactName: 'WebTools-NG-${version}-${arch}.AppImage'
  }
}).catch(err => {console.error(err); process.exitCode=1})
