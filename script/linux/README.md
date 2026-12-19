# WebTools-NG on Bazzite

Run from the repository root with Node 22.12 or newer, npm and Git. The root
lock provides legacy UI dependencies. Skip its install hooks, including the
old Electron download and node-sass compilation. The Linux build has a
separate locked Webpack 5 and Electron toolchain.

```sh
npm ci --legacy-peer-deps --ignore-scripts --no-audit
npm --prefix script/linux ci --ignore-scripts --no-audit
node script/linux/node_modules/electron/install.js
node script/linux/releases.test.cjs
npm --prefix script/linux run build
```

On the desktop, run the test with a fresh temporary profile. It checks
whether the login form renders and the Node HTTP adapter loads. It does
not submit credentials or change a Plex server.

```sh
npm --prefix script/linux test
./dist_electron-linux/WebTools-NG-1.2.2-x86_64.AppImage
```

Close the old instance before replacing ~/Applications/WebTools-NG.AppImage.
The KDE launcher uses this stable path. Keep the optional provider keys out
of Git. Only JSON translations are included in the Linux resources.

This is a local compatibility build. It still relies on Vue 2 and Node
integration in the renderer. Keep navigation restricted to bundled content.
The original project's dependency audit includes legacy build tools and
does not directly measure the packaged application.
