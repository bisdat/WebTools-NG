// Mount the actual route in isolation. The mock never authenticates or starts jobs.
const http = require('node:http')
module.exports = async function testDashboard(web) {
  let fail = false
  const server=http.createServer((req,res)=>{
    const fixtures={
      '/activities': {MediaContainer:{Activity:[{type:'butler',title:'Butler tasks',progress:96}]}},
      '/butler': {ButlerTasks:{ButlerTask:[{name:'DeepMediaAnalysis',enabled:true,interval:1}]}},
      '/:/prefs': {MediaContainer:{Setting:[{id:'ButlerStartHour',value:2},{id:'ButlerEndHour',value:22}]}}
    }
    res.writeHead(!fail && req.method==='GET' && req.headers['x-plex-token']==='mock' && fixtures[req.url] ? 200 : 503, {'Content-Type':'application/json'})
    res.end(JSON.stringify(fixtures[req.url]))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  try {
    const port=server.address().port
    await web.executeJavaScript(`(async()=>{
      const vm=document.querySelector('#app').__vue__
      const page=vm.$router.options.routes.find(r=>r.name==='butler').component
      const component=(page.options || page).components.Maintenance
      vm.$store.commit('UPDATE_SELECTED_SERVER',{clientIdentifier:'fixture',name:'Demo',accessToken:'mock'})
      vm.$store.commit('UPDATE_SELECTED_SERVER_ADDRESS','http://127.0.0.1:${port}')
      const test=new vm.$options._base({parent:vm,render:h=>h(component)}).$mount()
      document.body.replaceChildren(test.$el)
      window.dashboardTest=test.$children[0]
    })()`)
    await new Promise(r=>setTimeout(r,750))
    const text=await web.executeJavaScript('document.body.innerText')
    if (!['96%','1 of 1','02:00','Demo'].every(v=>text.includes(v))) throw Error(text.slice(0,260))
    fail=true
    await web.executeJavaScript('window.dashboardTest.poll()')
    const error=await web.executeJavaScript('document.body.innerText')
    if (!error.includes('Activity unavailable') || error.includes('96%')) throw Error('Stale progress after failure')
    console.log('Dashboard test passed')
  } finally { server.close() }
}
