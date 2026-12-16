using System;
using System.IO;
using System.Text;
using System.Threading;

namespace OffBlocks {
    public sealed partial class LocalServer {
        // The HTTP handler and offline inspector must construct the same local page.
        private byte[] ProtectedHomepage(string file) {
            return EnvironmentBanner.Add(LocalProtection.Page(File.ReadAllBytes(file),Build.IndexSha256),Build);
        }

        // Independent reference for the approved local response policy. Any policy
        // change requires review, including changes to directives other than connect-src.
        private const string ReviewedLocalHeaders =
            "Content-Security-Policy: default-src 'none'; connect-src 'self'; script-src 'self' 'unsafe-inline'; " +
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; " +
            "media-src 'self' blob: data:; manifest-src 'self'; worker-src 'none'; object-src 'none'; " +
            "frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\n" +
            "Referrer-Policy: no-referrer\r\nX-DNS-Prefetch-Control: off\r\n";

        private static bool SingleMarker(string page,string marker) {
            int first=page.IndexOf(marker,StringComparison.Ordinal);
            return first>=0 && first==page.LastIndexOf(marker,StringComparison.Ordinal);
        }

        private string ReadOfflinePage(EnvironmentId target,CancellationToken token,out string page) {
            page=null;
            token.ThrowIfCancellationRequested();
            if(Build.EnvironmentName!=target.ToString() ||
               port!=(target==EnvironmentId.Original?8080:8081))
                return "The local environment identity does not match the selected build.";
            if(!String.Equals(LocalProtection.Headers,ReviewedLocalHeaders,StringComparison.Ordinal))
                return "The configured local connection policy differs from the reviewed policy.";

            try {
                string file=Resolve("/index.html");
                if(file==null)return "The local homepage is unavailable.";
                page=Encoding.UTF8.GetString(ProtectedHomepage(file)).Replace("\r\n","\n");
            } catch(InvalidOperationException) {
                return "The homepage or its local transformation differs from the reviewed game structure.";
            } catch(IOException) {
                return "The local homepage could not be read.";
            } catch(UnauthorizedAccessException) {
                return "The local homepage is inaccessible.";
            }
            token.ThrowIfCancellationRequested();
            string label=target==EnvironmentId.Original?"BASELINE":"DEVELOPMENT";
            if(!SingleMarker(page,"<title>["+label+" "+Build.GameVersion+"]") || !page.Contains(Build.BuildId))
                return "The protected homepage has the wrong environment label or build.";
            return null;
        }

        internal string CloudOfflineProblem(EnvironmentId target,CancellationToken token) {
            string page;
            string problem=ReadOfflinePage(target,token,out page);
            if(problem!=null)return problem;

            return CloudPageProblem(page,token);
        }

        private static string CloudPageProblem(string page,CancellationToken token) {
            // The original page is digest-pinned by LocalProtection.Page. These
            // checks inspect the transformed text only and never evaluate script.
            if(!SingleMarker(page,"const CL=Object.freeze({ses:null,list:Object.freeze([]),conf:null,msg:'Local saves only',busy:0,last:0});") ||
               !SingleMarker(page,"if(!s)h+=clCard();") ||
               !SingleMarker(page,"if(e.target.closest('[data-cl]')){e.preventDefault();e.stopImmediatePropagation()}") ||
               page.Contains("data-cl=\"in\"") || page.Contains("Save your progress online"))
                return "The disabled sign-in state or local-only controls are missing.";
            foreach(string marker in new[]{"const CLU=","function clSignIn(","function clLogin(",
                "function clTok(","function clJwt(","function clRestore(","clPush(false)",
                "accounts.google.com","/auth/v1/","/rest/v1/"}) {
                if(page.IndexOf(marker,StringComparison.OrdinalIgnoreCase)>=0)
                    return "An unexpected cloud authentication, restore or synchronization path remains.";
            }
            token.ThrowIfCancellationRequested();
            // The profile-deletion handler can still reference clApi. Require its
            // session guard and the sole throwing API stub, including for deletes.
            if(!SingleMarker(page,"function clApi(") ||
               !SingleMarker(page,"async function clApi(){throw new Error('Cloud access is disabled in this test environment.')}") ||
               !SingleMarker(page,"if(p&&p.cid&&typeof CL!=='undefined'&&CL.ses){Promise.race([clApi('saves?slot=eq.'"))
                return "The local API block or cloud deletion guard is missing or ambiguous.";
            if(!SingleMarker(page,"function clList(") || !SingleMarker(page,"async function clList(){return []}") ||
               !SingleMarker(page,"function clPush(") || !SingleMarker(page,"async function clPush(){return false}"))
                return "The local replacements for cloud reads or uploads are missing or ambiguous.";
            if(!SingleMarker(page,"if(u.origin===location.origin && (u.protocol==='http:' || u.protocol==='blob:'))return;") ||
               !SingleMarker(page,"e.preventDefault();e.stopImmediatePropagation();\n  }\n  window.addEventListener('click',guard,true);") ||
               !SingleMarker(page,"window.addEventListener('auxclick',guard,true);") ||
               !SingleMarker(page,"window.addEventListener('contextmenu',guard,true);"))
                return "The local navigation restrictions are incomplete.";
            if(!page.Contains("localStorage.getItem(SK)") ||
               !page.Contains("localStorage.setItem(SK,JSON.stringify(S))"))
                return "The reviewed local save read or write path is missing.";
            return null;
        }
    }
}
