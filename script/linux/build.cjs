const path = require('node:path')
const fs = require('node:fs')
const webpack = require('webpack')
const { VueLoaderPlugin } = require('vue-loader')
const root = path.resolve(__dirname, '../..')
const out = path.join(root, 'dist_electron-linux')
const dir = path.join(out, 'app')
const pkg = require('../../package.json')
const { name, productName, version, description, author } = pkg
const deps = path.join(__dirname, 'node_modules')
const app = { desktopName: 'webtools-ng.desktop', name, productName, version, description, author, main: 'background.js' }
fs.mkdirSync(dir, {recursive:true})
fs.copyFileSync(path.join(root, 'src/assets/plex-app-icon.png'), path.join(dir, 'webtools-ng.png'))
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(app))
const rev = require('child_process').execFileSync('git', ['rev-parse','--short','HEAD'], { cwd: root, encoding:'utf8' }).trim()
fs.writeFileSync(path.join(root,'public/version.json'), JSON.stringify({rev}))
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: http: data: blob:; font-src 'self' data:; connect-src https: http:; object-src 'none'; frame-src 'none'; base-uri 'none'">
<title>WebTools-NG</title></head>
<body><div id="app"></div><script src="./renderer.js"></script></body></html>`)
function config(main) {
  return {
    context: root, mode: 'production', target: main ? 'electron-main' : 'electron-renderer',
    entry: main ? './src/background.js' : ['./script/linux/transport.cjs', './src/main.js'],
    output: { path: dir, filename: main ? 'background.js' : 'renderer.js', publicPath: './' },
    devtool: false, optimization: { minimize: false }, performance: false,
    resolve: {
      alias: { '@': path.join(root,'src'), 'axios$': path.join(deps,'axios/dist/node/axios.cjs') },
      extensions: ['.js','.vue','.json'], modules:[deps,'node_modules']
    },
    resolveLoader: { modules:[deps] },
    module: { rules: [
      {test:/transport\.cjs$|[\\/]src[\\/].*\.(js|vue)$/, resolve:{ aliasFields:[] }},
      {test:/\.vue$/, loader:'vue-loader'},
      {test:/\.css$/, use:[{loader:'style-loader',options:{esModule:false}},{loader:'css-loader',options:{esModule:false}}]},
      {test:/\.(png|jpe?g|svg|webp|gif|ttf|woff2?|eot)$/,type:'asset/resource'}
    ]},
    plugins:[new VueLoaderPlugin(),new webpack.DefinePlugin({
      'process.env.IS_ELECTRON':'true','process.env.BASE_URL':JSON.stringify('./'),
      'process.env.VUE_APP_VERSION':JSON.stringify(version)
    })]
  }
}
webpack([config(true),config(false)], (err,stats)=>{
  if (err) throw err
  console.log(stats.toString({all:false,errors:true,warnings:true}))
  if (stats.hasErrors()) process.exitCode=1
})
