using System;
using System.IO;
using System.Collections.Generic;
using System.Text;
using System.Text.RegularExpressions;

namespace OffBlocks {
    internal sealed class ResourceMap {
        private readonly Dictionary<string,List<string>> paths =
            new Dictionary<string,List<string>>(StringComparer.Ordinal);

        internal ResourceMap(string index,string reviewedHash) {
            // Use the same reviewed source as the in-memory game page. Never execute script.
            string page = Encoding.UTF8.GetString(LocalProtection.Page(File.ReadAllBytes(index),reviewedHash));
            const string marker = "const IMGMAP={";
            int start = page.IndexOf(marker, StringComparison.Ordinal);
            if (start < 0) throw new InvalidDataException("Missing local resource table.");
            start += marker.Length;
            int end = page.IndexOf("};",start,StringComparison.Ordinal);
            if (end < 0) throw new InvalidDataException("Incomplete local resource table.");
            var pair = new Regex(@"\A""(?<file>img/(?:clean/)?[A-Za-z0-9_-]+\.webp|xp/[A-Za-z0-9_-]+\.json)"":""(?<key>/_blob/[a-f0-9]{32})""\z");
            var seen = new HashSet<string>(StringComparer.Ordinal);
            foreach(string entry in page.Substring(start,end-start).Split(',')) {
                Match match = pair.Match(entry.Trim());
                string key = match.Groups["key"].Value;
                string file = "/" + match.Groups["file"].Value;
                if (!match.Success || !seen.Add(file))
                    throw new InvalidDataException("Unexpected local resource entry.");
                List<string> candidates;
                if (!paths.TryGetValue(key,out candidates)) {
                    candidates = new List<string>();
                    paths.Add(key,candidates);
                }
                // v432 IMGREV uses the last entry for an address. Keep identical aliases.
                candidates.Insert(0,file);
            }
            if (seen.Count != 473 || paths.Count != 467)
                throw new InvalidDataException("Resource table differs from the reviewed v432 inventory.");
        }

        internal IEnumerable<string> Addresses { get { return paths.Keys; } }

        internal IEnumerable<string> Candidates(string path) {
            if (!path.StartsWith("/_blob/",StringComparison.Ordinal)) {
                yield return path;
                yield break;
            }
            List<string> files;
            if (paths.TryGetValue(path,out files))
                foreach(string file in files) yield return file;
        }
    }
}
