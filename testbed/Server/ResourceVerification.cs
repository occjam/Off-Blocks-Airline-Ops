using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace OffBlocks {
    public sealed partial class LocalServer {
        // Pin the release manifest independently of the files that it describes.
        internal const string InventoryHash = "5DBCFEB6B54E4EC340C4013BD84AF32E9BB24F7A7515B5122CDF9CDD96CB0AB9";
        internal string GameRoot { get { return root; } }
        internal string LayoutRoot { get { return compatibilityRoot; } }
        internal string InventoryPath { get { return Path.Combine(Path.GetDirectoryName(root),Build.Release.InventoryName); } }

        private static string Digest(byte[] bytes) {
            using(var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","");
        }

        // The digest fixes the exact rows with blank names, not just their count.
        private const string ReviewedNetworkHash = "99EF0ECACE7AF36DDA6CAAA2EE8312AAE20EF1E38990D8ACF6CC68C123D6A812";
        internal const int ReviewedBlankNames = 67;

        private static bool AirportTable(byte[] data) {
            var parser=new JavaScriptSerializer { MaxJsonLength=10000000 };
            var table=parser.DeserializeObject(Encoding.UTF8.GetString(data)) as Dictionary<string,object>;
            object value;
            if(table==null || !table.TryGetValue("ap",out value))return false;
            var rows=value as object[];
            if(rows==null || rows.Length!=4007)return false;
            int blankNames=0;
            foreach(object entry in rows) {
                var row=entry as object[];
                if(row==null || row.Length<5 || String.IsNullOrWhiteSpace(row[0] as string))return false;
                if(row[1]!=null && !(row[1] is string))return false;
                if(String.IsNullOrWhiteSpace(row[1] as string))blankNames++;
                double lat=Convert.ToDouble(row[3]),lon=Convert.ToDouble(row[4]);
                if(row[3]==null || row[4]==null || Math.Abs(lat)>90 || Math.Abs(lon)>180)return false;
            }
            return blankNames==ReviewedBlankNames;
        }

        // No listener, browser, HTTP requests or writes. The caller supplies only an environment.
        internal string ResourceProblem(EnvironmentId target,CancellationToken token) {
            string current="environment directories";
            try {
                string folder=target==EnvironmentId.Original?"Baseline":"Development";
                if(Build.EnvironmentName!=target.ToString() ||
                   Path.GetFileName(root)!=folder || Path.GetFileName(compatibilityRoot)!=folder ||
                   port!=(target==EnvironmentId.Original?8080:8081) ||
                   !Plain(Path.GetDirectoryName(root)) || !Plain(root) ||
                   !Plain(Path.GetDirectoryName(compatibilityRoot)) || !Plain(compatibilityRoot))
                    return "Environment directories or build identity do not match.";
                current="Inventory.csv";
                if(!Plain(InventoryPath))return "The inventory must be a regular local file.";
                byte[] inventory=File.ReadAllBytes(InventoryPath);
                if(Digest(inventory)!=Build.Release.Manifest)return "The inventory differs from the approved inventory.";
                var expected=new Dictionary<string,string>(StringComparer.Ordinal);
                using(var lines=new StringReader(Encoding.UTF8.GetString(inventory))) {
                    lines.ReadLine();
                    string line;
                    while((line=lines.ReadLine())!=null) {
                        // Only the pinned, fully quoted v432 manifest reaches this parser.
                        var fields=line.Split(new[]{"\",\""},StringSplitOptions.None);
                        if(fields.Length!=5)return "Unexpected inventory format.";
                        expected.Add(fields[0].Trim('"'),fields[4].Trim('"'));
                    }
                }
                if(expected.Count!=Build.Release.Files || expected["index.html"]!=Build.IndexSha256 ||
                   expected["network.json"]!=ReviewedNetworkHash)
                    return "The game inventory is incomplete or belongs to another build.";

                foreach(var pair in expected) {
                    token.ThrowIfCancellationRequested();
                    current=pair.Key;
                    // These are repository metadata, legal pages and the disabled worker.
                    // They are not requested by the local gameplay resource verifier.
                    if(current==".nojekyll" || current=="README.md" || current=="terms.html" ||
                       current=="privacy.html" || current=="sw.js")continue;
                    byte[] data;
                    if(current=="xp/PRN.json") {
                        current="PRN_layout.json";
                        data=ReadPrnLayout();
                    } else {
                        string file=Resolve("/"+current);
                        if(file==null)return "Cannot resolve "+current+" locally.";
                        data=File.ReadAllBytes(file);
                    }
                    if(data==null || Digest(data)!=pair.Value)return "Missing or changed resource: "+current;
                    if(current=="network.json" && !AirportTable(data))return "The airport table is invalid.";
                    if(current=="index.html")EnvironmentBanner.Add(LocalProtection.Page(data,Build.IndexSha256),Build);
                }
                current="homepage resource table";
                var mapping=new ResourceMap(Resolve("/index.html"),Build.IndexSha256);
                var seen=new HashSet<string>(StringComparer.Ordinal);
                int addresses=0;
                foreach(string address in mapping.Addresses) {
                    token.ThrowIfCancellationRequested();
                    addresses++;
                    string shared=null;
                    foreach(string path in mapping.Candidates(address)) {
                        string digest;
                        if(!expected.TryGetValue(path.Substring(1),out digest) || !seen.Add(path))
                            return "A mapped path is missing from the inventory or repeated.";
                        current=path.Substring(1);
                        if(Resolve(path)==null)return "Cannot resolve mapped resource "+current+".";
                        if(shared!=null && shared!=digest)return "Shared address has conflicting files at "+current+".";
                        shared=digest;
                    }
                    if(shared==null)return "A mapped address has no local file.";
                }
                if(addresses!=467 || seen.Count!=473)return "Incomplete v432 resource mapping.";
                return null;
            } catch(OperationCanceledException) { throw; }
              catch(Exception) { return "Could not verify "+current+". Check the file and its permissions."; }
        }
    }
}
