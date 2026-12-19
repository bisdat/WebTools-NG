<template>
  <section class="monitor" aria-label="Live maintenance">
    <header>
      <div><small>PLEX MEDIA SERVER</small><h2>Live maintenance</h2></div>
      <button @click="poll" :disabled="busy || !endpoint">{{ busy ? 'Checking…' : 'Refresh' }}</button>
    </header>
    <p v-if="!endpoint">{{ connecting ? 'Connecting…' : 'Select a connected server above to view maintenance.' }}</p>
    <template v-else>
      <div class="summary">
        <div><small>Server</small><strong>{{ server.name }}</strong></div>
        <div><small>Window · server time</small><strong>{{ plan ? plan.window : '—' }}</strong></div>
        <div><small>Enabled tasks</small><strong>{{ plan ? enabled + ' of ' + plan.tasks.length : '—' }}</strong></div>
      </div>
      <article aria-live="polite">
        <small>{{ checked ? 'Last activity check · ' + checked : 'Checking Plex…' }}</small>
        <strong v-if="error" class="warning">{{ error }}</strong>
        <strong v-else-if="checked && !active.length">No maintenance activity reported</strong>
        <div v-for="(item,i) in active" :key="i">
          <strong>{{ item.title }} {{ item.subtitle }} <span v-if="item.progress !== null">{{ item.progress }}%</span></strong>
          <progress v-if="item.progress !== null" :value="item.progress" max="100"></progress>
        </div>
        <div v-if="active.length">Plex reports activity progress, which can reset between items.</div>
        <strong v-if="log && log.latest">Last queued for deep analysis · {{ log.latest }}</strong>
      </article>
      <p v-if="planError" class="warning">Schedule unavailable. Check server permissions.</p>
      <p v-if="logError" class="warning">{{ logError }}</p>
      <template v-if="log">
        <header><h5>Recent events</h5>
          <button @click="onlyFailures = !onlyFailures">{{ onlyFailures ? 'Show all' : 'Failures · ' + failures.length }}</button>
        </header>
        <small>Recent server logs · up to 100 matching lines. {{ log.candidates !== null ? 'Last credits batch: ' + log.candidates.toLocaleString() + ' candidates.' : '' }}</small>
        <div class="events">
          <div class="rowline" v-for="(entry,i) in visibleEvents" :key="i">
            <time>{{ entry.time }}</time><b :class="{warning: entry.kind === 'Failure'}">{{ entry.kind }}</b><div>{{ entry.title }}</div>
          </div>
          <p v-if="!visibleEvents.length">No matching events in recent logs.</p>
        </div>
      </template>
      <details v-if="plan">
        <summary>Maintenance schedule · {{ plan.tasks.length }} tasks</summary>
        <div class="task" v-for="(task,i) in plan.tasks" :key="i">
          <span>{{ task.name }}</span><b>{{ !task.enabled ? 'Disabled' : task.interval === 1 ? 'Daily' : task.interval ? 'Every '+task.interval+' days' : 'Enabled' }}{{ task.enabled && task.randomized ? ' · random start' : '' }}</b>
        </div>
      </details>
    </template>
  </section>
</template>
<script>
import axios from 'axios'
import { wtconfig, wtutils } from '../../General/wtutils'
const { activity, schedule, readHistory } = require('./maintenance')
function initial() {
  return {active:[], plan:null, log:null, logError:'', planError:false, busy:false, checked:'', error:'', onlyFailures:false}
}
export default {
  data: initial,
  computed: {
    server() { return this.$store.getters.getSelectedServer },
    connecting() { return this.$store.getters.getSelectedServerAddressUpdateInProgress },
    endpoint() { return !this.connecting && this.server?.clientIdentifier && this.server.accessToken && this.$store.getters.getSelectedServerAddress || '' },
    enabled() { return this.plan.tasks.filter(t=>t.enabled).length },
    failures() { return this.log.events.filter(e=>e.kind==='Failure') },
    visibleEvents() { return this.onlyFailures ? this.failures : this.log.events }
  },
  watch: {endpoint:'restart', server:'restart'},
  mounted() { this.restart() },
  beforeDestroy() { this.stop() },
  methods: {
    stop() { clearTimeout(this.timer); this.request?.abort() },
    restart() {
      this.stop()
      Object.assign(this.$data, initial())
      this.nextPlan = this.nextLog = 0
      this.poll()
    },
    async poll() {
      if (!this.endpoint || this.busy) return
      clearTimeout(this.timer)
      this.busy = true
      this.request = new AbortController()
      const {signal} = this.request
      const id = this.server.clientIdentifier
      const get = async path => (await axios.get(this.endpoint + path, {
        headers:{...wtutils.PMSHeader, 'X-Plex-Token':this.server.accessToken},
        maxRedirects:0, timeout:6000, signal
      })).data
      try {
        const tasks = [get('/activities').then(activity)]
        const updatePlan = Date.now() >= this.nextPlan
        if (updatePlan) tasks.push(Promise.all([get('/butler'),get('/:/prefs')]).then(values=>schedule(...values)))
        const host = wtconfig.get('Maintenance.sshHosts', {})[id]
        const updateLog = host && Date.now() >= this.nextLog
        if (updateLog) tasks.push(readHistory(host,signal))
        const results = await Promise.allSettled(tasks)
        if (signal.aborted) return
        const status = results.shift()
        this.active = status.value || []
        this.checked = new Date().toLocaleTimeString()
        this.error = status.status==='rejected' ? 'Activity unavailable. Retrying in 15 seconds.' : ''
        if (updatePlan) {
          this.plan = results.shift().value || null
          this.planError = !this.plan
          this.nextPlan = Date.now() + (this.plan ? 300000 : 60000)
        }
        if (updateLog) {
          this.log = results.shift().value || null
          this.logError = this.log ? '' : 'SSH log feed unavailable.'
          this.nextLog = Date.now()+30000
        } else if (!host) this.logError = 'API only · No SSH log source configured for this server.'
      } finally {
        if (!signal.aborted) {
          this.busy = false
          this.timer = setTimeout(()=>this.poll(),15000)
        }
      }
    }
  }
}
</script>
<style scoped>
.monitor{font-size:.93rem;color:#243446;margin-bottom:1.4rem;max-width:1040px}
header,.task{display:flex;align-items:center;justify-content:space-between;gap:12px}
header h2,header h5{margin:0;font-weight:600}
small,time{font-size:.8rem;color:#57697b}
button{color:#164c70;background:white;border:1px solid #bac9d5;border-radius:6px;padding:6px 12px}
button:hover{background:#edf5fa}
.summary,article,.events,details{border:1px solid #dae1e7;border-radius:9px;margin:12px 0;padding:14px;background:white}
.summary{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:10px}
strong{display:block;overflow-wrap:anywhere;font-size:1.04rem}
article{background:#152c41;color:#eef5ff}
article small{color:#bbcedf}
article strong{margin:6px 0}
article span{float:right;color:#ffce66}
progress{width:100%;accent-color:#edac22}
.events{max-height:225px;overflow:auto;padding:0 12px}
.rowline{display:grid;grid-template-columns:139px 110px 1fr;align-items:baseline;gap:6px;overflow-wrap:anywhere}
.rowline,.task{padding:8px 0;border-bottom:1px solid #e7ecf1}
.warning{color:#b43724}
article .warning{color:#ffcd90}
summary{cursor:pointer;font-weight:600}
</style>
