const { execFile } = require('child_process')

// Fixed remote command. Neither server metadata nor user input is shell code.
const readEvents = `cd "/srv/plex/config/Library/Application Support/Plex Media Server/Logs" || exit 1
test -r "Plex Media Server.log" || exit 1
for n in 5 4 3 2 1 current; do
  file="Plex Media Server.$n.log"
  if [ "$n" = current ]; then file="Plex Media Server.log"; fi
  if [ -r "$file" ]; then
    LC_ALL=C grep -aE 'Butler: (Scheduling deep analysis for:|Scheduling credits marker creation for:|Adding new credits markers for|Periodic metadata refresh complete|Done doing work|Waking up|Starting delayed task)|Completed credits detection for item|Shutting down with signal' "$file"
  fi
done | tail -100 | cut -c1-360`

async function readHistory(host, signal) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(host)) throw new Error('Invalid SSH alias')
  return new Promise((resolve, reject) => {
    execFile('/usr/bin/ssh', ['-nT', '-oBatchMode=yes', '-oStrictHostKeyChecking=yes',
      '-oConnectTimeout=4', '-oClearAllForwardings=yes', host, readEvents],
    { timeout: 8000, maxBuffer: 131072, signal }, (err, text) =>
      err ? reject(new Error('Log connection unavailable')) : resolve(history(text)))
  })
}

function history(text) {
  const events = []
  let latest = '', candidates = null
  for (const line of text.split('\n')) {
    const stamp = line.match(/^([A-Z][a-z]{2} \d{1,2}), \d{4} (\d\d:\d\d:\d\d)/)
    if (!stamp) continue
    const time = stamp[1] + ' · ' + stamp[2]
    const add = (kind, title) => events.push({time, kind, title})
    const film = line.match(/Butler: Scheduling deep analysis for: (.+)/)
    const credits = line.match(/Completed credits detection for item (\d+) \(success: (\d+), failures: (\d+)\)/)
    const count = line.match(/Butler: Adding new credits markers for (\d+) items/)
    const task = line.match(/Butler: Starting delayed task (\w+)/)
    if (film) {
      latest = film[1].trim()
      add('Deep analysis', latest)
    } else if (credits) {
      latest = ''
      add(Number(credits[3]) ? 'Failure' : 'Credits', 'Credits · item ' + credits[1] +
        ' · ' + credits[2] + ' succeeded, ' + credits[3] + ' failed')
    } else if (count) {
      candidates = Number(count[1])
      add('Credits', candidates.toLocaleString() + ' candidates identified')
    } else if (task) add('Started', task[1])
    else if (line.includes('Butler: Periodic metadata refresh complete')) add('Completed', 'Metadata refresh')
    else if (line.includes('Butler: Scheduling credits marker')) latest = ''
    else if (/Butler: (Waking up|Done doing work)|Shutting down with signal/.test(line)) {
      latest = ''
      add('Scheduler', line.includes('Waking up') ? 'Started' : 'Stopped')
    }
  }
  return {events:events.reverse(), latest, candidates}
}

function schedule(tasks, prefs) {
  const rows = tasks?.ButlerTasks?.ButlerTask
  const settings = prefs?.MediaContainer?.Setting
  if (!Array.isArray(rows) || !Array.isArray(settings)) throw new Error('Invalid schedule')
  const hour = id => {
    const setting = settings.find(item => item.id === id)
    return setting ? String(setting.value ?? setting.default).padStart(2, '0') + ':00' : '—'
  }
  return {
    window: hour('ButlerStartHour') + ' – ' + hour('ButlerEndHour'),
    tasks: rows.map(t => ({name:t.title || t.name.replace(/([a-z])([A-Z])/g,'$1 $2'),
      enabled: t.enabled === true, interval:t.interval, randomized:t.scheduleRandomized}))
      .sort((a,b)=>Number(b.enabled)-Number(a.enabled) || a.name.localeCompare(b.name))
  }
}

function activity(data) {
  const container = data?.MediaContainer
  if (container?.size === 0) return []
  if (!Array.isArray(container?.Activity)) throw new Error('Invalid activity response')
  return container.Activity.filter(a => /butler|analy|credit|intro|thumbnail|metadata|loudness/i.test(a.type+' '+a.title))
    .map(a => ({title:a.title || a.type, subtitle:a.subtitle,
      progress:Number.isFinite(a.progress) && a.progress>=0 && a.progress<=100 ? a.progress : null}))
}
module.exports = {readHistory, history, activity, schedule}
