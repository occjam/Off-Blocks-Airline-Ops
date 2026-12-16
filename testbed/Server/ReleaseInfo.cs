using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

namespace OffBlocks {
 internal sealed class ReleaseInfo {
    internal const string Frozen="2f04fbc6098087aba9e18d48f33598e9eb7060b9";
    internal static readonly string Home=Path.GetFullPath(Path.Combine(Path.GetDirectoryName(typeof(LocalServer).Assembly.Location),"..",".."));
    internal static readonly string Store=Path.Combine(Home,"Releases");
    internal static readonly string Approvals=Path.Combine(Home,"Approvals");
    internal static readonly string Current=Path.Combine(Store,"current.txt");
    internal string Commit,Version,Manifest,Index,Folder;
    internal int Files;
    internal bool IsBase {get{return Commit==Frozen;}}
    internal string Profile {get{return IsBase?"Development":"Dev-"+Commit;}}
    internal static bool Valid(string sha){return sha!=null && Regex.IsMatch(sha,@"\A[0-9a-f]{40}\z");}
    internal string GameCommit {get{return Maintenance?"8357f6f86f09214aeda1c2c2a358a48963158607":Commit;}}
    internal bool Maintenance {get{return Version=="v432-integrated";}}
    internal string InventoryName {get{return Maintenance?"Development-inventory.csv":"Inventory.csv";}}
    internal static ReleaseInfo Preview(){
        var r=Baseline();
        r.Version="v432-integrated";
        r.Index="C6B9BF1F5874BDF76D1A98D804E8319B3FE97613AFA2C2A4E40DC2E3A26414DF";
        r.Manifest="B8F3F07689FFE0C1115749CB22D17FDF79B0031C9DBB4349A0D271AA43BF90B1";
        return r;
    }
    internal static ReleaseInfo Baseline(){
        return new ReleaseInfo{Commit=Frozen,Version="v432",Manifest=LocalServer.InventoryHash,Index=LocalProtection.Reviewed,Folder=Home,Files=1555};
    }
    internal static void Plain(string path){
        if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new IOException("Redirected synchronization path.");
    }
    internal static void Ensure(string path){Directory.CreateDirectory(path);Plain(path);}
    internal static string Digest(Stream input){
        using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(input)).Replace("-","");
    }
    internal static string Digest(string file){using(var s=File.OpenRead(file))return Digest(s);}
    internal static string Approval(string commit){
        if(!Valid(commit))throw new InvalidDataException();
        return Path.Combine(Approvals,commit+".txt");
    }
    // Local review record. Never read approval decisions from the network or the candidate.
    internal static ReleaseInfo Review(string commit){
        if(commit==Frozen)return Baseline();
        string file=Approval(commit);
        Plain(Approvals);Plain(file);
        string[] a=File.ReadAllLines(file);
        if(a.Length!=4 || a[0]!=commit || !Regex.IsMatch(a[1],@"\Av[0-9]{1,8}\z") ||
           !Regex.IsMatch(a[2],@"\A[A-F0-9]{64}\z") || !Regex.IsMatch(a[3],@"\A[A-F0-9]{64}\z"))
            throw new InvalidDataException("Invalid local release approval.");
        return new ReleaseInfo{Commit=commit,Version=a[1],Manifest=a[2],Index=a[3],Folder=Path.Combine(Store,commit)};
    }
    internal static ReleaseInfo Installed(string commit){
        var r=Review(commit);
        if(!r.IsBase){
            Plain(Store);Plain(r.Folder);
            string manifest=Path.Combine(r.Folder,"Repository-v432","Inventory.csv");
            Plain(Path.GetDirectoryName(manifest));Plain(manifest);
            if(Digest(manifest)!=r.Manifest)throw new InvalidDataException("Inventory mismatch.");
            r.Files=File.ReadAllLines(manifest).Length-1;
        }
        return r;
    }
    internal static void Activate(string commit){
        Plain(Store);
        var temp=Path.Combine(Store,Guid.NewGuid().ToString("N")+".tmp");
        File.WriteAllText(temp,commit);
        if(File.Exists(Current)){Plain(Current);File.Replace(temp,Current,null);}
        else File.Move(temp,Current);
    }
    internal bool Same(ReleaseInfo other){
        return Commit==other.Commit && Version==other.Version && Manifest==other.Manifest && Index==other.Index;
    }
    internal void Stage(byte[] archive,CancellationToken token){
        if(IsBase || !Same(Review(Commit)))throw new InvalidOperationException("Approval changed.");
        Plain(Store);
        if(Directory.Exists(Folder)) {Installed(Commit);return;}
        string scratch=Path.Combine(Store,"pending-"+Guid.NewGuid().ToString("N"));
        string repo=Path.Combine(scratch,"Repository-v432");
        string data=Path.Combine(repo,"Development");
        string layout=Path.Combine(scratch,"Compatibility-v432","Development");
        var rows=new SortedDictionary<string,string>(StringComparer.Ordinal);
        var paths=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var safe=new Regex(@"\A(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\z");
        long total=0;
        using(var zip=new ZipArchive(new MemoryStream(archive),ZipArchiveMode.Read)){
            string prefix="Off-Blocks-Airline-Ops-"+Commit+"/";
            foreach(var e in zip.Entries){
                token.ThrowIfCancellationRequested();
                if(!e.FullName.StartsWith(prefix,StringComparison.Ordinal))throw new InvalidDataException("Wrong archive revision.");
                string name=e.FullName.Substring(prefix.Length);
                if(name.EndsWith("/") || name=="" || name.StartsWith("docs/") || name.StartsWith("testbed/") || name.StartsWith(".github/"))continue;
                if(name!=".nojekyll" && !safe.IsMatch(name))throw new InvalidDataException("Unexpected path.");
                if(!paths.Add(name)||paths.Count>5000||e.Length>32000000||(total+=e.Length)>150000000)throw new InvalidDataException("Archive limit.");
                bool prn=name=="xp/PRN.json";
                if(!prn && Regex.IsMatch(name,@"(?i)(^|/)(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|/|$)"))throw new InvalidDataException();
                string dst=prn?Path.Combine(layout,"PRN_layout.json"):Path.Combine(data,name);
                Directory.CreateDirectory(Path.GetDirectoryName(dst));
                using(var input=e.Open())using(var output=new FileStream(dst,FileMode.CreateNew,FileAccess.Write)){
                    var buffer=new byte[65536];int n;
                    while((n=input.Read(buffer,0,buffer.Length))>0){
                        if(output.Position+n>e.Length)throw new InvalidDataException();
                        output.Write(buffer,0,n);
                    }
                    if(output.Length!=e.Length)throw new InvalidDataException();
                }
                rows.Add(name,"\""+name+"\",\"game\",\""+e.Length+"\",\"-\",\""+Digest(dst)+"\"");
            }
        }
        string inventory=Path.Combine(repo,"Inventory.csv");
        File.WriteAllText(inventory,"\"Path\",\"Category\",\"Bytes\",\"GitBlob\",\"SHA256\"\n"+String.Join("\n",rows.Values)+"\n",new UTF8Encoding(false));
        if(Digest(inventory)!=Manifest || Digest(Path.Combine(data,"index.html"))!=Index)throw new InvalidDataException("Review fingerprints do not match.");
        Files=rows.Count;
        token.ThrowIfCancellationRequested();
        Directory.Move(scratch,Folder);
    }
 }
}
