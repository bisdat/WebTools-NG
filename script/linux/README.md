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

## Live maintenance

Choose a connected Plex server, then open Plex Media Server → Butler scheduled
tasks. The monitor reads activities every 15 seconds and the schedule and
window every five minutes. Leaving the page cancels requests. Refresh checks
activity immediately. Starting a task still requires the separate Run button.

Plex activity progress can reset between titles. A credits batch count is
the last number of candidates logged, not a remaining queue. The history
shows at most 100 matching lines across the current and five rotated logs.
Failed credits detections count once per logged item result. A scheduled
film is not proof of successful analysis.

The optional Linux log reader expects the server's Plex logs under
`/srv/plex/config/Library/Application Support/Plex Media Server/Logs`.
With WebTools-NG closed, set `Maintenance.sshHosts` in its local JSON
configuration to an object mapping Plex machine identifiers to trusted SSH
aliases. Leave it empty for API-only mode. The reader uses the desktop user's
existing keys and known hosts, runs a fixed read-only command every 30 seconds
while the page is open and keeps results in memory. No remote installation
or Plex token transfer over SSH is required.

Run `node script/linux/maintenance.test.cjs` for parser checks. The desktop
smoke test also mounts the monitor against a loopback fixture and checks
that stale progress clears after a simulated outage.

## Desktop integration and sign-in

Install the AppImage as `~/Applications/WebTools-NG.AppImage`. Use
`webtools-ng.desktop` as the launcher filename and the bundled
`src/assets/plex-app-icon.png` as its icon. The launcher opens WebTools-NG.

Keep me signed in stores a Plex token in an encrypted, owner-only file
under Electron's user data directory. It requires an available desktop
keyring. Sign out removes the local token. An offline startup preserves it
for retry. A rejected token (HTTP 401) clears it. The password and 2FA code
are used only for the initial login.

To exercise the vault across two desktop processes using a dummy token,
run from the repository root with the Linux dependencies installed.

```sh
export WTNG_TEMP_PROFILE=$(mktemp -d /tmp/wtng-session-XXXXXXXX)
script/linux/node_modules/electron/dist/electron script/linux/session-test.cjs write
script/linux/node_modules/electron/dist/electron script/linux/session-test.cjs read
unset WTNG_TEMP_PROFILE
```
