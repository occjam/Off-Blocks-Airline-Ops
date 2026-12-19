const recovery5=(()=>{
const get=id=>S.dispatch5?.[id]
const cost=(q,n)=>n*([0,15,110][q.care]||0)*ECO()
function valid(q,L){
 if(!q||q.tail!==L.f.reg||q.dep!==L.dep||q.route!==L.r.o+'-'+L.r.d||q.id!==L.id)return false
 if(q.kind==='cancel')return !!S.cxl?.[L.id]
 if(S.cxl?.[L.id]||dvCx(L.id))return false
 if(!Number.isFinite(q.delay)||q.delay<0||!Number.isFinite(q.dur)||q.dur<1)return false
 if(q.kind==='lease')return lvLevel()>=4&&L.g.b>=45&&S.wl!=='off'
 if(q.kind==='wait')return !(L.f.mx?.until>L.dep+q.delay*MIN)&&!mxRisk(L.f,L.t).ground
 if(q.kind==='swap'){
 const sp=mxSpare(L,q.reg,q.hold)
 return sp&&sp.f.reg===q.reg&&sp.dly+q.hold===q.delay
 }
 return false
}
function quote(id,hold=0,care=1){
 const s=ops.snapshot(),a=s.list.find(x=>x.id===id)
 if(!a||!a.can||a.user||isCg(TY[a.f.code])||!Number.isInteger(care)||care<0||care>2||![0,15,30,45,60].includes(hold))return
 const {r,f,dir}=a,tail=f.reg,t=TY[f.code],g=geom(r,t),dep=a.dep*MIN,L={id,r,f,t,g,dir,dep,arr:dep+g.b*MIN}
 const estimate=x=>econ(r,x,TY[x.code],dir,rng(hs(id))(),dep)
 const e=estimate(f),total=Math.round(e.pax),plans=[],route=r.o+'-'+r.d
 const add=(kind,name,x,base)=>{
 const reg=x?.reg||'',delay=x?base+hold:null,q={id,dep,tail,route,kind,reg,hold,care,delay}
 
 const gx=x?geom(r,TY[x.code]):g
 if(!gx)return
 const dur=(dir&&gx.rb)||gx.b,end=dep+((delay||0)+dur)*MIN
 q.dur=dur; if(x&&!valid(q,L))return; if(kind==='swap'&&Object.values(S.dispatch5||{}).some(v=>v.id!==id&&v.kind==='swap'&&v.reg===reg&&v.end+30*MIN>dep&&v.dep<end+30*MIN))return
 const b=x&&x!==f?estimate(x):e,pax=x?Math.min(total,b.seats??x.seats??t[3]):0,left=total-pax
 const fee=kind==='lease'?Math.max(2,g.b/60)*(1500+(f.seats||t[3])*12)-(b.cb?.crew||0)-(b.cb?.mxr||0):kind==='swap'&&dir?['fuel','crew','land','nav'].reduce((n,k)=>n+(b.cb?.[k]||0),0):0
 const extra=Math.round(cost(q,left)+hold*(x?40:0)*ECO()+(kind==='swap'||kind==='lease'?pax*(15+delay/6)*ECO()+fee:kind==='wait'?base*40*ECO():dep-now()<12*HRMS?left*85*ECO():0))
 const profit=Math.round((x?b.rev*(kind==='wait'?1:.97)-b.cost:0)-extra)
 plans.push({...q,name,pax,left,cost:extra,profit,end,dur,type:x?.code,aid:Math.round(cost(q,left))})
 }
 const wait=Math.max(0,Math.ceil(((f.mx?.until||0)-dep)/MIN))
 if(wait<=720)add('wait',wait?'Wait for release':'Keep aircraft',f,wait)
 for(const x of S.fleet){if(x===f)continue
 const sp=mxSpare(L,x.reg,hold)
 if(sp)add('swap',x.code+' · '+x.reg,x,sp.dly)}
 if(lvLevel()>=4&&g.b>=45&&S.wl!=='off')add('lease','Wet lease',f,180)
 add('cancel','Cancel flight',null,0)
 return {s,a,total,plans,hold,care,prior:JSON.stringify(get(id)||null),base:Math.round(e.rev-e.cost)}
}
function commit(data,p){
 if(tab!=='opm'||LOCKED||RLD||!SK||!document.querySelector('#occ')||+localStorage.getItem(SK+'_t')>SAVT)return false
 const fresh=quote(data.a.id,data.hold,data.care)
 if(!fresh||fresh.prior!==data.prior||p&&!fresh.plans.some(x=>JSON.stringify(x)===JSON.stringify(p)))return false
 const id=data.a.id,old=get(id),log0=S.occLog,rev=SAVT
 if(!p&&!old)return false
 S.dispatch5??={}
 if(p)S.dispatch5[id]=p;else delete S.dispatch5[id]
 if(p?.kind==='cancel')(S.cxl??={})[id]=now()
 S.occLog=[{time:now()/MIN,msg:fresh.a.code+' · '+(p?p.name+' · '+(p.delay==null?'cancelled':'+'+p.delay+' min'):'Recovery removed')},...(log0||[])].slice(0,30)
 FLC.clear();save()
 if(RLD||SAVT===rev){if(old)S.dispatch5[id]=old;else delete S.dispatch5[id];if(p?.kind==='cancel')delete S.cxl[id];S.occLog=log0;return false}
 return true
}
function settle(L){
 const q=get(L.id)
 if(!q)return
 delete S.dispatch5[L.id]
 if(!valid(q,L)){log('Recovery no longer eligible · '+L.id+' · standard dispatch applies');return}
 return q
}
function overflow(q,L,e){
 if(!q||q.kind!=='swap'||!q.left)return
 const {r,dir,id,dep}=L,n=Math.min(q.left,Math.max(0,q.pax+q.left-e.pax))
 if(!n)return
 if((S.rbq??=[]).some(x=>x.id===id))return
 S.rbq.push({id,key:pk(r),from:dir?r.d:r.o,to:dir?r.o:r.d,pax:n,p0:n,rpp:e.rev/Math.max(1,e.pax),t:dep,why:'Smaller replacement',adv:0,r:r.o+'-'+r.d})
 rbS().pax+=n;e.cost+=cost(q,n)
}
return {quote,commit,settle,get,overflow,cost}
})()


