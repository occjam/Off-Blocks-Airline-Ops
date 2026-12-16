using System;
using System.Threading;

namespace OffBlocks {
    public sealed partial class LocalServer {
        // Inspect the same digest-pinned, locally transformed v432 page as the
        // HTTP handler. Never invoke game code or issue a leaderboard request.
        internal string LeaderboardOfflineProblem(EnvironmentId target,CancellationToken token) {
            string page;
            string problem=ReadOfflinePage(target,token,out page);
            if(problem!=null)return problem;

            const string start="/* ---------- leaderboard (v276) ---------- */";
            const string end="function wlBg()";
            int first=page.IndexOf(start,StringComparison.Ordinal);
            int last=page.IndexOf(end,StringComparison.Ordinal);
            if(first<0 || last<=first || !SingleMarker(page,start) || !SingleMarker(page,end))
                return "The reviewed leaderboard section is missing or ambiguous.";
            string board=page.Substring(first,last-first);
            const string read="rows=await clApi('board?select=user_id,airline,level,net_worth&order=net_worth.desc&limit=50')";
            if(!SingleMarker(board,"async function lbOpen(){") || !SingleMarker(board,read) ||
               !SingleMarker(page,"clApi('board?") || !SingleMarker(page,"function clApi(") ||
               !SingleMarker(page,"async function clApi(){throw new Error('Cloud access is disabled in this test environment.')}"))
                return "The ranking read path or its local API block has changed.";

            token.ThrowIfCancellationRequested();
            // The original uploader submits the airline, level and net worth.
            // Only the inert replacement and the session-gated call may remain.
            if(!SingleMarker(page,"const CL=Object.freeze({ses:null,list:Object.freeze([]),conf:null,msg:'Local saves only',busy:0,last:0});") ||
               !SingleMarker(page,"function clPush(") ||
               !SingleMarker(page,"async function clPush(){return false}") ||
               !SingleMarker(board,"try{if(CL.ses)await clPush(1)}catch(e){}") ||
               page.Contains("on_conflict=user_id") || page.Contains("net_worth:clWorth()") ||
               page.Contains("clPush(false)") || page.Contains("clPush(true)"))
                return "The score submission block or automatic ranking update restrictions have changed.";

            const string blocker="if(e.target.closest('[data-cl]')){e.preventDefault();e.stopImmediatePropagation()}";
            int guard=page.IndexOf(blocker,StringComparison.Ordinal);
            if(guard<0 || guard>=first || !SingleMarker(page,blocker) ||
               !SingleMarker(board,"return CL.ses?h+'<div class=\"card\" id=\"lbc\">") ||
               !SingleMarker(board,"data-cl=\"lb\" style=\"margin-top:8px\">Retry</button>") ||
               !SingleMarker(board,"e.target.closest('[data-cl=\"lb\"]');if(b){e.preventDefault();lbOpen()}},true);"))
                return "The leaderboard display, retry control or early click block has changed.";
            foreach(string direct in new[]{"fetch(","XMLHttpRequest","sendBeacon(","WebSocket(","EventSource("})
                if(board.IndexOf(direct,StringComparison.OrdinalIgnoreCase)>=0)
                    return "An unexpected network operation appears in the leaderboard section.";
            return null;
        }
    }
}
