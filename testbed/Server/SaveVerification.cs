using System.Threading;

namespace OffBlocks {
    public sealed partial class LocalServer {
        // Both builds intentionally use the same key names. The browser profile
        // and the loopback origin provide separate storage boundaries.
        internal string SaveOfflineProblem(EnvironmentId target,CancellationToken token) {
            string page;
            string problem=ReadOfflinePage(target,token,out page);
            if(problem!=null)return problem;
            problem=CloudPageProblem(page,token);
            if(problem!=null)return problem;
            if(page.Contains("gom_sb") || page.Contains("localStorage.setItem(p.k,JSON.stringify(r.data))"))
                return "An unexpected cloud session or save restore path remains.";

            foreach(string marker in new[]{
                "PR=JSON.parse(localStorage.getItem('gom_pr')",
                "localStorage.getItem('gom2')",
                "CUR=localStorage.getItem('gom_cur')",
                "const pf=PR.find(p=>p.id===CUR);if(pf){SK=pf.k;",
                "sessionStorage.getItem('gom_ok')!==pf.id",
                "const prSave=()=>{try{localStorage.setItem('gom_pr',JSON.stringify(PR))",
                "localStorage.setItem('gom_cur',i)"
            }) if(!SingleMarker(page,marker))
                return "The local airline list, selection or save key assignment has changed.";

            // The protected v432 page removes cloud restore. Both remaining
            // creation paths use the same key prefix but different profile fields.
            const string newId="const i='p'+Date.now().toString(36);";
            const string standard=newId+
                "PR.push({id:i,name:nm,ceo:ceo,k:'gom2_'+i,pin:pn?pinH(pn):0});prSave();";
            const string guest="else if(k==='guest'){"+newId+
                "PR.push({id:i,name:'New airline',k:'gom2_'+i,pin:0});prSave();go(i)";
            if(!SingleMarker(page,standard))
                return "Standard airline creation or its save key is missing, changed or duplicated.";
            if(!SingleMarker(page,guest))
                return "Guest airline creation or its save key is missing, changed or duplicated.";
            string remaining=page.Replace(standard,"").Replace(guest,"");
            if(remaining.Contains("gom2_") ||
               System.Text.RegularExpressions.Regex.IsMatch(remaining,@"\bPR\s*\.\s*push\s*\("))
                return "An additional airline creation or save key assignment requires review.";

            token.ThrowIfCancellationRequested();
            foreach(string marker in new[]{
                "const x=SK&&localStorage.getItem(SK);if(x){const J=JSON.parse(x);S=Object.assign(S,J)",
                "const save=()=>{if(RLD||!SK)return;try{const o=+localStorage.getItem(SK+'_t')||0;if(o>SAVT){RLD=1;location.reload();return}",
                "localStorage.setItem(SK,JSON.stringify(S));SAVT=Math.max(Date.now(),SAVT+1);localStorage.setItem(SK+'_t',String(SAVT))",
                "localStorage.setItem(SK,JSON.stringify(s))"
            }) if(!SingleMarker(page,marker))
                return "The local save, import, restore or newer-save protection has changed.";
            return null;
        }
    }
}
