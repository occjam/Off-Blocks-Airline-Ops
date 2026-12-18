const snapshot={...localStorage};const fixed=Number(sessionStorage.clock)||Date.now();sessionStorage.clock=fixed;Date.now=()=>Number(sessionStorage.clock);window.issues=[]
addEventListener('error',e=>issues.push(e.message))
addEventListener('unhandledrejection',e=>issues.push(String(e.reason)))
const originalFetch=fetch
window.fetch=async (url,opt={})=>{
 if(String(url).includes('/rest/v1/')){
  const body=opt.body&&JSON.parse(opt.body)
  if(body?.data)sessionStorage.mock=JSON.stringify(body)
  return new Response(sessionStorage.mock?'['+sessionStorage.mock+']':'[]',{headers:{'Content-Type':'application/json'}})
 }
 return originalFetch(url,opt)
}

