const assert=require('node:assert/strict')
const embedded=s=>s.match(/data:image\/[\w+.-]+;base64,[A-Za-z0-9+/=]+/g)||[]
function once(s,from,to){
 const n=s.indexOf(from)
 if(n<0||s.indexOf(from,n+1)!==-1)throw Error('Missing or ambiguous build field '+from)
 return s.slice(0,n)+to+s.slice(n+from.length)
}
function labels(html,from,to,port,nextPort,build,nextBuild){
 const orig=embedded(html)
 for(const field of ['<title>DEV ','DEVELOPMENT · ','STAGE ','<small>DEV · ']){
  const prefix=field+from
  if(html.includes(prefix))html=html.split(prefix).join(field+to)
 }
 html=once(html,'http://127.0.0.1:'+port+'"','http://127.0.0.1:'+nextPort+'"')
 html=once(html,'name="off-blocks-build" content="'+build+'"','name="off-blocks-build" content="'+nextBuild+'"')
 if(from==='P2A')html=html.replace(/PACKAGE 2A/gi,'STAGE 2B.3')
 if(embedded(html).length!==orig.length||orig.some((x,i)=>embedded(html)[i]!==x))throw Error('Artwork changed during version update')
 return html
}
module.exports={once,embedded,labels}
