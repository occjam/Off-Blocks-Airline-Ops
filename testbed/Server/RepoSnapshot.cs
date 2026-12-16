using System;
using System.IO;
using System.Net;
using System.Linq;
using System.Text;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Threading;

namespace OffBlocks {
 internal sealed class RepoSnapshot {
    const string Repo="occjam/Off-Blocks-Airline-Ops";
    const string Api="https://api.github.com/repos/"+Repo+"/";
    internal string Main,Development,Launcher,Tasks,Summary,Changes,Conflicts,CheckedFrom;
    internal DateTime Time;
    internal bool Eligible,IndexPR,IndexChanged; internal string IndexBlob;
    internal readonly List<string> Proposals=new List<string>();

    static byte[] Read(string url,int max,CancellationToken token){
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        var req=(HttpWebRequest)WebRequest.Create(url);
        req.UserAgent="OffBlocks-ControlCentre/0.8";
        req.Timeout=20000;req.ReadWriteTimeout=15000;req.AllowAutoRedirect=false;
        req.AutomaticDecompression=DecompressionMethods.GZip;
        using(token.Register(req.Abort))
        using(var response=(HttpWebResponse)req.GetResponse())
        using(var stream=response.GetResponseStream())
        using(var data=new MemoryStream()){
            if(response.StatusCode!=HttpStatusCode.OK || response.ContentLength>max)throw new IOException("Unexpected GitHub response.");
            var buffer=new byte[65536];int n;
            while((n=stream.Read(buffer,0,buffer.Length))>0){
                token.ThrowIfCancellationRequested();
                if(data.Length+n>max)throw new IOException("Download too large.");
                data.Write(buffer,0,n);
            }
            return data.ToArray();
        }
    }
    internal static byte[] Archive(string sha,CancellationToken token){
        if(!ReleaseInfo.Valid(sha))throw new InvalidDataException();
        return Read("https://codeload.github.com/"+Repo+"/zip/"+sha,65000000,token);
    }
    static T Get<T>(string route,CancellationToken token){
        return new JavaScriptSerializer{MaxJsonLength=10000000}.Deserialize<T>(Encoding.UTF8.GetString(Read(Api+route,10000000,token)));
    }
    public sealed class Branch {public string name{get;set;} public Head commit{get;set;}}
    public sealed class Head {public string sha{get;set;}}
    public sealed class Pull {public int number{get;set;} public string title{get;set;} public Head head{get;set;}}
    public sealed class Change {public string filename{get;set;} public string previous_filename{get;set;} public string status{get;set;}}
    public sealed class Diff {public string status{get;set;} public Change[] files{get;set;}}
    public sealed class Content {public string content{get;set;}}
    static string Sha(string sha){if(!ReleaseInfo.Valid(sha))throw new InvalidDataException();return sha;}
    static bool Game(string path){
        return path!=null && !path.StartsWith("docs/",StringComparison.Ordinal) && !path.StartsWith("testbed/",StringComparison.Ordinal)
            && !path.StartsWith(".github/",StringComparison.Ordinal) && path!="README.md";
    }
    internal static string[] Paths(Change[] changes){
        return changes.SelectMany(v=>new[]{v.filename,v.previous_filename}).Where(Game).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
    }
    internal static RepoSnapshot Fetch(string local,CancellationToken token){
        var snapshot=new RepoSnapshot{CheckedFrom=Sha(local)};
        var branches=Get<Branch[]>("branches?per_page=100",token);
        Func<string,string> tip=name=>Sha(branches.Single(b=>b.name==name).commit.sha);
        snapshot.Main=tip("main");snapshot.Development=tip("development");
        snapshot.Launcher=branches.Any(b=>b.name=="testbed-sync-0.8.0")?tip("testbed-sync-0.8.0"):"unavailable";
        var diff=snapshot.Development==local ? new Diff{status="identical",files=new Change[0]}:
            Get<Diff>("compare/"+local+"..."+snapshot.Development,token);
        var files=Paths(diff.files);
        snapshot.IndexChanged=files.Contains("index.html",StringComparer.OrdinalIgnoreCase);
        try{snapshot.IndexBlob=Sha(Get<Head>("contents/index.html?ref="+snapshot.Development,token).sha);}
        catch(Exception){token.ThrowIfCancellationRequested();snapshot.IndexBlob=null;}
        bool complete=diff.files.Length<300 && (diff.status=="ahead"||diff.status=="identical");
        snapshot.Summary=!complete?"History diverged or comparison incomplete. Review required.":
            files.Length==0?"Game content current":"Review "+files.Length+" changed game paths";
        snapshot.Eligible=complete && files.Length>0;
        snapshot.Changes=String.Join("\n",diff.files.Select(v=>v.status+"   "+v.filename+(v.previous_filename==null?"":"   from "+v.previous_filename)));
        if(snapshot.Changes.Length==0)snapshot.Changes="No incoming file changes.";
        var notes=new List<string>();
        var touched=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        foreach(var file in files)touched[file]="development";
        Action<string,string> mark=(path,who)=>{
            string earlier;
            if(touched.TryGetValue(path,out earlier))notes.Add(path+"   •   "+earlier+" and "+who);
            else touched[path]=who;
        };
        if(snapshot.Main!=ReleaseInfo.Frozen && snapshot.Main!=snapshot.Development){
            var prod=Get<Diff>("compare/"+ReleaseInfo.Frozen+"..."+snapshot.Main,token);
            foreach(var file in Paths(prod.files))mark(file,"main");
            if(prod.files.Length>=300||prod.status!="ahead")notes.Add("Production comparison incomplete.");
        }
        var pulls=Get<Pull[]>("pulls?state=open&per_page=100",token);
        foreach(var pull in pulls.Take(4)){
            var who="PR #"+pull.number;
            snapshot.Proposals.Add(who+"   "+pull.title+"   "+Sha(pull.head.sha).Substring(0,8));
            var changed=Get<Change[]>("pulls/"+pull.number+"/files?per_page=100",token);
            if(changed.Length>=100)notes.Add(who+" file list may be incomplete.");
            foreach(var file in Paths(changed)){mark(file,who);if(file.Equals("index.html",StringComparison.OrdinalIgnoreCase))snapshot.IndexPR=true;}
        }
        if(pulls.Length>4)notes.Add("Additional proposals need review on GitHub.");
        snapshot.Conflicts=notes.Count==0?"No overlapping game paths found in this comparison.":String.Join("\n",notes);
        var document=Get<Content>("contents/docs/coordination/TASKS.md?ref="+snapshot.Development,token);
        snapshot.Tasks=String.Join("\n",Encoding.UTF8.GetString(Convert.FromBase64String(document.content)).Split('\n')
            .Where(l=>l.StartsWith("| ")&&l.Contains("-0")).Select(l=>l.Trim('|',' ','\r').Replace(" | ","   ·   ")));
        if(snapshot.Tasks.Length==0)snapshot.Tasks="See the task register on development.";
        snapshot.Time=DateTime.UtcNow;
        return snapshot;
    }
 }
}



