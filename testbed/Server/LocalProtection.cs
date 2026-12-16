using System;
using System.Security.Cryptography;
using System.Text;

namespace OffBlocks {
    internal static class LocalProtection {
        // Limit the served page to the reviewed v432 build. Never fall back to original HTML.
        internal const string Reviewed = "8E6B7B94ACE0E9B983E24121D1CB5C3C96E80BD8ABEBA686B4BD0B941AF8C2EA";
        internal const string Headers =
            "Content-Security-Policy: default-src 'none'; connect-src 'self'; script-src 'self' 'unsafe-inline'; " +
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; " +
            "media-src 'self' blob: data:; manifest-src 'self'; worker-src 'none'; object-src 'none'; " +
            "frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n" +
            "Referrer-Policy: no-referrer\r\nX-DNS-Prefetch-Control: off\r\n";

        private const string LocalOnly = @"
const CL=Object.freeze({ses:null,list:Object.freeze([]),conf:null,msg:'Local saves only',busy:0,last:0});
async function clApi(){throw new Error('Cloud access is disabled in this test environment.')}
async function clList(){return []}
async function clPush(){return false}
function clUi(){}
function clCard(){return '<div class=""card"" id=""clc""><b>Local saves only</b><div class=""mut"">Google sign-in, cloud saves and leaderboard access are disabled.</div></div>'}
document.addEventListener('click',function(e){
  if(e.target.closest('[data-cl]')){e.preventDefault();e.stopImmediatePropagation()}
},true);
";
        private const string Guard = @"
<script>
(function(){
  function guard(e){
    const link=e.target.closest && e.target.closest('a[href],area[href]');
    if(!link)return;
    try{
      const u=new URL(link.getAttribute('href'),location.href);
      if(u.origin===location.origin && (u.protocol==='http:' || u.protocol==='blob:'))return;
    }catch(ignore){}
    e.preventDefault();e.stopImmediatePropagation();
  }
  window.addEventListener('click',guard,true);
  window.addEventListener('auxclick',guard,true);
  window.addEventListener('contextmenu',guard,true);
})();
</script>
";
        private static int Unique(string page,string token) {
            int i=page.IndexOf(token,StringComparison.Ordinal);
            if(i<0 || page.IndexOf(token,i+token.Length,StringComparison.Ordinal)>=0)
                throw new InvalidOperationException("Unrecognised game structure.");
            return i;
        }
        internal static byte[] Page(byte[] bytes,string reviewedHash) {
            using(var sha=SHA256.Create())
                if(BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","")!=reviewedHash)
                    throw new InvalidOperationException("Unreviewed game version.");
            string page=Encoding.UTF8.GetString(bytes);
            int start=Unique(page,"const CLU=");
            int end=Unique(page,"/* ---------- welcome and login page (v273) ---------- */");
            if(end<=start) throw new InvalidOperationException();
            page=page.Substring(0,start)+LocalOnly+page.Substring(end);
            int login=Unique(page,"if(!s)h+='<div class=\"card\" style=\"margin-top:14px\"><b>'+(first?'Save your progress online'");
            int next=page.IndexOf('\n',login);
            if(next<0) throw new InvalidOperationException();
            page=page.Substring(0,login)+"if(!s)h+=clCard();"+page.Substring(next);
            page=page.Replace("(p.cid?'Backed up online':'This device only')","'This device only'");
            page=page.Insert(Unique(page,"</head>"),Guard);
            return Encoding.UTF8.GetBytes(page);
        }
    }
}
