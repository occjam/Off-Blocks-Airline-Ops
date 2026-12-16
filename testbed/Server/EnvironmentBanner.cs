using System;
using System.Net;
using System.Text;

namespace OffBlocks {
    internal static class EnvironmentBanner {
        // Scoped to the local page. Native disclosure keeps the keyboard controls
        // and the expanded content in normal layout flow.
        const string Style = @"
<style>
.ob-local {
  color:#e7f0fa; background:#0e1925; border:1px solid #304357;
  border-left:3px solid var(--ob-accent);border-radius:7px;
  margin:0 0 6px;text-align:left;font:12px/1.4 system-ui,sans-serif;
  min-width:0;max-width:100%;
}
.ob-local>summary {
  display:flex;align-items:center;flex-wrap:wrap;gap:3px 8px;
  min-height:32px;padding:5px 9px;cursor:pointer;list-style:none;
  font-size:11px;font-weight:600;letter-spacing:.025em;
}
.ob-local>summary::-webkit-details-marker{display:none}
.ob-local>summary:focus-visible{outline:2px solid var(--ob-accent);outline-offset:2px}
.ob-local>summary strong{color:var(--ob-accent);letter-spacing:.065em}
.ob-local>summary span{color:#c1d2e2}
.ob-local>summary b{margin-left:auto;color:var(--ob-accent);font-size:11px}
.ob-local>summary b:after{content:' +'}
.ob-local[open]>summary b:after{content:' −'}
.ob-local>div{border-top:1px solid #304357;padding:8px 10px;max-height:32vh;overflow:auto}
.ob-local dt{color:#b0c3d7;font-size:11px;margin-top:6px}
.ob-local dd{margin:1px 0 0;overflow-wrap:anywhere;font:12px/1.45 var(--mono)}
.ob-local dl{margin:0}
@media(max-width:420px){
  .ob-local>summary{gap:3px 5px;padding:5px 6px;font-size:10px;min-height:36px}
  .ob-local>summary strong{letter-spacing:.025em}
  .ob-local>summary b{font-size:10px}
}
</style>
";
        static string Entry(string label,string value) {
            return "<dt>"+label+"</dt><dd>"+WebUtility.HtmlEncode(value)+"</dd>";
        }

        static string InsertOnce(string page,string anchor,string extra,bool before) {
            int i=page.IndexOf(anchor,StringComparison.Ordinal);
            if(i<0 || page.IndexOf(anchor,i+anchor.Length,StringComparison.Ordinal)>=0)
                throw new InvalidOperationException("Cannot place local environment label.");
            return page.Insert(before ? i : i+anchor.Length,extra);
        }

        internal static byte[] Add(byte[] protectedPage,LocalBuild build) {
            bool original=build.EnvironmentName=="Original";
            string name=original ? "BASELINE" : "DEVELOPMENT";
            string color=original ? "#79c4ff" : "#ffb45c";
            string badge="<details class=\"ob-local\" style=\"--ob-accent:"+color+"\">"+
                "<summary title=\"Show or hide local build details\"><strong>"+name+
                "</strong><span>"+WebUtility.HtmlEncode(build.GameVersion)+
                "</span><span>LOCAL SAVE ONLY</span><b>Build</b></summary>"+
                "<div>Local test environment. Cloud saves and leaderboard access are disabled.<dl>"+
                (build.Release.Maintenance?Entry("Weather","Standard startup"):"")+Entry("Local build",build.BuildId)+Entry("Game base commit",build.SourceRevision)+
                Entry("Reviewed index.html SHA-256",build.IndexSha256)+"</dl></div></details>";
            string page=Encoding.UTF8.GetString(protectedPage);
            page=InsertOnce(page,"</head>",Style,true);
            page=InsertOnce(page,"<title>","["+name+" "+build.GameVersion+"] ",false);
            page=InsertOnce(page,"<div class=\"hud\">",badge,false);
            // The welcome screen is built as a single-quoted JavaScript string.
            string loginBadge=badge.Replace("\\","\\\\").Replace("'","\\'").Replace("\r","\\r").Replace("\n","\\n");
            page=InsertOnce(page,"<div id=\"lgw\" style=\"text-align:center;padding:10px 0 0\">",loginBadge,false);
            return Encoding.UTF8.GetBytes(page);
        }
    }
}
