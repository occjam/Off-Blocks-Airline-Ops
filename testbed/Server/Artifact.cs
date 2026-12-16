using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Security.Cryptography;

namespace OffBlocks {
 internal sealed class Artifact {
    internal string[] Assets=new string[0]; internal string Label,Hash,Blob,Time;
    internal static string Record {get{return Path.Combine(ReleaseInfo.Home,"Claude-handoff.txt");}}
    static bool ValidLabel(string s){return Regex.IsMatch(s,@"\A[A-Za-z0-9][A-Za-z0-9._ -]{0,63}\z");}
    internal static Artifact Inspect(string file,string label){
        if(!ValidLabel(label))throw new InvalidDataException("Enter a version or short label using letters, numbers, spaces, dots, hyphens or underscores.");
        if(!Regex.IsMatch(file,@"(?i)\.html?\z") || !Path.IsPathRooted(file) || file.StartsWith(@"\\") ||
           new DriveInfo(Path.GetPathRoot(file)).DriveType!=DriveType.Fixed)throw new InvalidDataException("Select a local HTML export.");
        ReleaseInfo.Plain(file);
        using(var f=File.OpenRead(file)){
            if(f.Length<20||f.Length>16777216)throw new InvalidDataException("Choose an HTML export up to 16 MB.");
            byte[] data=new BinaryReader(f).ReadBytes((int)f.Length);
            if(data.Length!=f.Length||!Regex.IsMatch(Encoding.UTF8.GetString(data,0,Math.Min(8192,data.Length)),@"(?i)<!doctype\s+html\b|<html\b"))
                throw new InvalidDataException("This file does not look like an HTML document.");
            byte[] header=Encoding.ASCII.GetBytes("blob "+data.Length.ToString(System.Globalization.CultureInfo.InvariantCulture)+"\0");
            using(var sha=SHA1.Create()){
                sha.TransformBlock(header,0,header.Length,header,0);
                sha.TransformFinalBlock(data,0,data.Length);
                f.Position=0;
                return new Artifact{Label=label,Hash=ReleaseInfo.Digest(f),Time=DateTime.UtcNow.ToString("u"),Blob=BitConverter.ToString(sha.Hash).Replace("-","").ToLowerInvariant()};
            }
        }
    }
    internal static Artifact Load(){
        ReleaseInfo.Plain(ReleaseInfo.Home);
        if(!File.Exists(Record))return null;
        ReleaseInfo.Plain(Record);
        if(new FileInfo(Record).Length>4194304)throw new InvalidDataException();
        var a=File.ReadAllLines(Record);
        if(a.Length<4||a.Length>6004||!ValidLabel(a[0])||!Regex.IsMatch(a[1],@"\A[A-F0-9]{64}\z")||!ReleaseInfo.Valid(a[2])||
            !Regex.IsMatch(a[3],@"\A\d{4}-\d\d-\d\d \d\d:\d\d:\d\dZ\z"))throw new InvalidDataException();
        return new Artifact{Assets=System.Linq.Enumerable.ToArray(System.Linq.Enumerable.Skip(a,4)),Label=a[0],Hash=a[1],Blob=a[2],Time=a[3]};
    }
    internal void Save(){
        ReleaseInfo.Plain(ReleaseInfo.Home);
        string tmp=Record+"."+Guid.NewGuid().ToString("N");
        File.WriteAllLines(tmp,System.Linq.Enumerable.Concat(new[]{Label,Hash,Blob,Time},Assets));
        if(File.Exists(Record)){ReleaseInfo.Plain(Record);File.Replace(tmp,Record,null);}
        else File.Move(tmp,Record);
    }
    internal string Status(string local,RepoSnapshot remote){
        bool same=Hash==local;
        var s="Local Development "+(same?"matches":"differs");
        if(remote==null||!ReleaseInfo.Valid(remote.IndexBlob))return s+"  ·  GitHub comparison unavailable";
        bool match=Blob==remote.IndexBlob;
        s+="  ·  GitHub development "+(match?"matches":"differs");
        if(!match && !same && remote.IndexChanged)s+="\nPossible conflict. GitHub and the handoff both differ from local index.html.";
        if(!match && remote.IndexPR)s+="\nOpen proposal touches index.html. Check for overlapping edits.";
        if(!match||!same)s+="\nReview differences before integration. File hashes cannot establish which edit came first.";
        return s;
    }
 }
}

