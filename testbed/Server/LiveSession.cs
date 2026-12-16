using System;
using System.IO;
using System.Text;

namespace OffBlocks {
    public sealed partial class LocalServer {
        private volatile LiveSession live;
        internal sealed class LiveSession {
            internal readonly string Id=Guid.NewGuid().ToString("N");
            internal readonly bool Probe;
            internal volatile string Result;
            internal volatile bool Reopening;
            internal LiveSession(bool probe) { Probe=probe; }
            internal string Query { get { return "?ob="+Id; } }
            internal bool Report(string request) {
                string start="/_ob/"+Id+"/";
                if(!request.StartsWith(start,StringComparison.Ordinal))return false;
                string status=request.Substring(start.Length);
                switch(status) {
                    case "ready": case "saved": case "restored": case "storage": case "cloud":
                    case "board": case "resource": case "wrong": case "error":
                        Result=status;return true;
                    default:return false;
                }
            }
            internal byte[] Add(byte[] page) {
                string script=@"<script>
(async function(){
const id='__ID__',probe=__TEST__,report=s=>fetch('/_ob/'+id+'/'+s,{cache:'no-store'});
try{
 for(let n=0;n<300;n++){
  if(typeof AP!=='undefined'&&Object.keys(AP).length===4007&&typeof save==='function')break;
  await new Promise(r=>setTimeout(r,100));
 }
 if(typeof AP==='undefined'||Object.keys(AP).length!==4007)return report('resource');
 if(!Object.isFrozen(CL)||CL.ses!==null||(await clList()).length||await clPush(false)||await clPush(true))return report('cloud');
 for(const route of ['saves','saves?slot=eq.disposable','board?select=user_id']){
   let denied=false;try{await clApi(route)}catch(e){denied=String(e.message).includes('disabled')}
   if(!denied)return report(route.startsWith('board')?'board':'cloud');
 }
 if(!probe)return report('ready');
 if(!navigator.userAgent.includes('Edg/'))return report('wrong');
 const marker='OB-'+id;
 if(__REOPEN__){
    if(PR.length!==1||!SK||PR[0].k!==SK||PR[0].name!==marker||S.name!==marker||
       JSON.parse(localStorage.getItem(SK)).name!==marker)return report('storage');
    await report('restored');window.close();return;
 }
 if(PR.length===0){
   if(localStorage.getItem('gom_pr')!==null||localStorage.getItem('gom_cur')!==null||localStorage.getItem('gom2')!==null)return report('storage');
   await lbOpen();
   if(!document.body.innerText.includes('Retry'))return report('board');
   loginView();
   const guest=document.querySelector('[data-ac=guest]');
   if(!guest)return report('storage');
   sessionStorage.setItem('ob-probe',id);guest.click();return;
 }
 if(PR.length!==1||!SK||PR[0].k!==SK||!SK.startsWith('gom2_')||CUR!==PR[0].id)return report('storage');
 if(sessionStorage.getItem('ob-probe')===id){
    sessionStorage.removeItem('ob-probe');
    PR[0].name=marker;S.name=marker;prSave();save();
    if(JSON.parse(localStorage.getItem(SK)).name!==marker)return report('storage');
    location.reload();return;
 }
 if(PR[0].name!==marker||S.name!==marker||JSON.parse(localStorage.getItem(SK)).name!==marker)return report('storage');
 await report('saved');window.close();
}catch(e){await report('error')}
})();
</script>".Replace("__REOPEN__",Reopening?"true":"false").Replace("__ID__",Id).Replace("__TEST__",Probe?"true":"false");
                return Encoding.UTF8.GetBytes(Encoding.UTF8.GetString(page)+script);
            }
        }
        internal LiveSession StartSession(bool probe) {
            lock(gate) {
                if(listener!=null)throw new InvalidOperationException("Environment already in use.");
                var current=new LiveSession(probe);
                live=current;
                try { Start();return current; }
                catch {live=null;throw;}
            }
        }
    }
}
