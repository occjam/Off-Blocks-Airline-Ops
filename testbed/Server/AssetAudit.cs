using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.VisualBasic.FileIO;
namespace OffBlocks {
 internal sealed class AssetAudit {
    internal int Matched,Missing,Changed,Mapped,Unknown,Extra;
    internal string Revision;
    internal readonly List<string> Issues=new List<string>();
    internal bool Review {get{return Issues.Count>0;}}
    internal string Summary {get{return Matched+" matched   ·   "+Changed+" changed   ·   "+Missing+" missing   ·   "+Extra+" new\n"+Mapped+" mapped only   ·   "+Unknown+" unverified";}}
    static bool Asset(string path){return Regex.IsMatch(path,@"(?i)\.(json|webp|png|jpe?g|gif|avif|svg|csv|geojson)\z");}
    static InvalidDataException Bad(){return new InvalidDataException("Invalid asset report. Check the CSV columns, paths, duplicate entries and fingerprints.");}
    static bool Fingerprint(string value){return Regex.IsMatch(value,@"\A[0-9a-fA-F]{64}\z");}
    static void Validate(string[] a){
        if(a.Length!=4 || a[0].Length>256 || a[0]!=".nojekyll" && !Regex.IsMatch(a[0],@"\A[A-Za-z0-9_][A-Za-z0-9._/-]*\z")||
            a[0].Contains("..")||a[0].Contains("//")||a[0].EndsWith("/"))throw Bad();
        if(a[1]!=""&&!Regex.IsMatch(a[1],@"\A[0-9]{1,12}\z"))throw Bad();
        if(a[2]!=""&&!Fingerprint(a[2]))throw Bad();
        if(a[3]!="own panel file" && a[3]!="IMGMAP mapped asset" && a[3]!="missing")throw Bad();
        if(a[3]=="missing"&&(a[1]!=""||a[2]!=""))throw Bad();
    }
    internal static string[] Read(string file){
        if(!file.EndsWith(".csv",StringComparison.OrdinalIgnoreCase)||!Path.IsPathRooted(file)||file.StartsWith(@"\\")||
            new DriveInfo(Path.GetPathRoot(file)).DriveType!=DriveType.Fixed)throw Bad();
        ReleaseInfo.Plain(file);
        var lines=new List<string>();
        using(var s=File.OpenRead(file)){
            if(s.Length>4194304)throw Bad();
            using(var csv=new TextFieldParser(s,new UTF8Encoding(false,true))){
                csv.SetDelimiters(",");csv.HasFieldsEnclosedInQuotes=true;
                var header=csv.ReadFields();
                if(header==null||string.Join(",",header)!="relative_path,size_bytes,sha256,source,blob_id_or_url,notes")throw Bad();
                while(!csv.EndOfData){
                    var a=csv.ReadFields();
                    if(a==null||a.Length!=6||lines.Count>=6000)throw Bad();
                    if(a[3]=="external reference (URL found in index.html)" && Regex.IsMatch(a[0],@"^https?://"))continue;
                    var row=a.Take(4).ToArray();Validate(row);
                    lines.Add(string.Join("\t",row));
                }
            }
        }
        if(lines.Count==0)throw Bad();
        return lines.ToArray();
    }
    internal static AssetAudit Check(Artifact art,ReleaseInfo release){
        if(art.Assets.Length==0)return null;
        var audit=new AssetAudit{Revision=release.GameCommit};
        var entries=new Dictionary<string,string[]>(StringComparer.Ordinal);
        var seen=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach(var line in art.Assets){
            var a=line.Split('\t');Validate(a);
            if(!seen.Add(a[0]))throw Bad();
            entries.Add(a[0],a);
        }
        string[] index;
        if(!entries.TryGetValue("index.html",out index)||index[3]!="own panel file"||
           !art.Hash.Equals(index[2],StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("The report must include the SHA-256 of this exact index.html.");
        string file=Path.Combine(release.Folder,"Repository-v432",release.InventoryName);
        ReleaseInfo.Plain(file);
        using(var input=File.OpenRead(file)){
            if(ReleaseInfo.Digest(input)!=release.Manifest)throw new InvalidDataException("Development inventory failed verification.");
            input.Position=0;
            using(var csv=new TextFieldParser(input)){
                csv.SetDelimiters(",");csv.ReadFields();
                while(!csv.EndOfData){
                    var local=csv.ReadFields();var path=local[0];
                    if(!Asset(path))continue;
                    string[] a;
                    if(!entries.TryGetValue(path,out a)){audit.Unknown++;audit.Issues.Add("Unlisted   "+path);continue;}
                    entries.Remove(path);
                    if(a[3]=="missing"){audit.Missing++;audit.Issues.Add("Missing   "+path);}
                    else if((a[1]!=""&&a[1]!=local[2])||(a[2]!=""&&!local[4].Equals(a[2],StringComparison.OrdinalIgnoreCase))){
                        audit.Changed++;audit.Issues.Add("Changed   "+path);
                    }else if(a[2]!="")audit.Matched++;
                    else if(a[3]=="IMGMAP mapped asset"){audit.Mapped++;audit.Issues.Add("Mapped only   "+path);}
                    else {audit.Unknown++;audit.Issues.Add("No fingerprint   "+path);}
                }
            }
        }
        foreach(var p in entries.Keys.Where(Asset)){audit.Extra++;audit.Issues.Add("Outside inventory   "+p);}
        audit.Issues.Sort(StringComparer.Ordinal);
        if(audit.Matched+audit.Issues.Count==0)throw Bad();
        return audit;
    }
 }
}

