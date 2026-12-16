using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

namespace OffBlocks {
    // Stage 4C-1. No entry point, auto-start, browser or cloud integration.
    public sealed partial class LocalServer : IDisposable {
        public enum EnvironmentId { Original, Development }
        public LocalBuild Build { get; private set; }
        readonly string root;
        readonly string compatibilityRoot;
        readonly int port;
        readonly object gate = new object();
        TcpListener listener;
        volatile ResourceMap resourceMap;
        readonly Queue<string> missing = new Queue<string>();
        public string[] ResourceWarnings {
            get { lock (missing) return missing.ToArray(); }
        }
        public event Action<string> ResourceUnavailable;
        private void WarnMissing(string path) {
            // Only record expected asset names, never query strings or arbitrary requests.
            if (!Regex.IsMatch(path, @"\A(?:/_blob/[a-f0-9]{32}|/(?:img|xp|mapimg|studio|icons)/[A-Za-z0-9_./-]{1,180})\z"))
                return;
            var notify=ResourceUnavailable;
            if(notify!=null) notify(path.Split('/')[1]);
            lock (missing) {
                if (missing.Count >= 100) missing.Dequeue();
                missing.Enqueue("Local resource unavailable: " + path);
            }
        }
        readonly HashSet<TcpClient> clients = new HashSet<TcpClient>();
        static readonly Dictionary<string,string> Types = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase) {
            {".html","text/html; charset=utf-8"}, {".js","text/javascript; charset=utf-8"},
            {".json","application/json"}, {".webmanifest","application/manifest+json"},
            {".png","image/png"}, {".jpg","image/jpeg"}, {".jpeg","image/jpeg"},
            {".webp","image/webp"}, {".ttf","font/ttf"}, {".woff2","font/woff2"},
            {".css","text/css; charset=utf-8"}, {".svg","image/svg+xml"}
        };
        public LocalServer(EnvironmentId target):this(target,ReleaseInfo.Baseline()) {}
        internal LocalServer(EnvironmentId target,ReleaseInfo release) {
            if(target==EnvironmentId.Development && release.IsBase)release=ReleaseInfo.Preview();
            if(target==EnvironmentId.Original && (!release.IsBase||release.Maintenance))throw new InvalidOperationException();
            if (target != EnvironmentId.Original && target != EnvironmentId.Development)
                throw new ArgumentOutOfRangeException("target");
            Build = new LocalBuild(target,release);
            bool original = target == EnvironmentId.Original;
            port = original ? 8080 : 8081;
            string location = release.Folder;
            root = Path.GetFullPath(Path.Combine(location, "Repository-v432",
                original ? "Baseline" : "Development"));
            compatibilityRoot = Path.GetFullPath(Path.Combine(location, "Compatibility-v432",
                original ? "Baseline" : "Development"));
        }
        public string Address { get { return "http://127.0.0.1:" + port + "/"; } }
        public bool Running { get { lock(gate) return listener != null; } }

        static bool Plain(string path) {
            return (File.GetAttributes(path) & FileAttributes.ReparsePoint) == 0;
        }
        // Only this fixed v432 asset lives outside the game tree. Never use URL text as its filename.
        byte[] ReadPrnLayout() {
            const string expected = "AFDF206F4FAA7F471B02375CAC9B15DE3A2C98649A8425DFBE76B25061C7D8D3";
            string file = Path.Combine(compatibilityRoot, "PRN_layout.json");
            try {
                if (!Plain(Path.GetDirectoryName(root)) || !Plain(root) ||
                    !Plain(Path.GetDirectoryName(compatibilityRoot)) || !Plain(compatibilityRoot) ||
                    !Plain(file)) return null;
                byte[] data;
                using (var reader = new BinaryReader(File.OpenRead(file))) {
                    if (reader.BaseStream.Length != 6092) return null;
                    data = reader.ReadBytes(6092);
                }
                using (var sha = SHA256.Create()) {
                    string digest = BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "");
                    return digest == expected ? data : null;
                }
            } catch (IOException) { return null; }
              catch (UnauthorizedAccessException) { return null; }
              catch (CryptographicException) { return null; }
        }
        string Resolve(string url) {
            string path = url.Split('?')[0];
            if (path == "/") path = "/index.html";
            if (path.Length > 220 || !path.StartsWith("/",StringComparison.Ordinal)) return null;
            string result = root;
            if (!Plain(root) || !Plain(Path.GetDirectoryName(root))) return null;
            foreach(string segment in path.Substring(1).Split('/')) {
                // Only plain relative asset names. Reject escaped separators, devices and streams.
                if (!Regex.IsMatch(segment, @"\A[A-Za-z0-9_-][A-Za-z0-9_.-]*\z") ||
                    segment.EndsWith(".",StringComparison.Ordinal) ||
                    Regex.IsMatch(segment, @"^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)",RegexOptions.IgnoreCase)) return null;
                result = Path.Combine(result,segment);
                if (!Plain(result)) return null;
            }
            return Types.ContainsKey(Path.GetExtension(result)) && File.Exists(result) ? result : null;
        }

        public void Start() {
            lock(gate) {
                if (listener != null) throw new InvalidOperationException("Already running.");
                if (Resolve("/index.html")==null || Resolve("/network.json")==null)
                    throw new IOException("Game directory or startup files unavailable.");
                resourceMap = new ResourceMap(Resolve("/index.html"),Build.IndexSha256);
                var server = new TcpListener(IPAddress.Loopback,port);
                try {
                    server.ExclusiveAddressUse = true;
                    server.Start(32);
                    listener = server;
                    server.BeginAcceptTcpClient(Accept,server);
                } catch(SocketException e) {
                    listener = null;
                    server.Stop();
                    throw new IOException(Address + (e.SocketErrorCode == SocketError.AddressAlreadyInUse ?
                        " is already occupied. The other process was left running." : " is unavailable. " + e.Message),e);
                } catch { listener = null; server.Stop(); throw; }
            }
        }
        void Accept(IAsyncResult ar) {
            var server = (TcpListener)ar.AsyncState;
            TcpClient client = null;
            lock(gate) {
                if (listener != server) return;
                try {
                    client = server.EndAcceptTcpClient(ar);
                    server.BeginAcceptTcpClient(Accept,server);
                } catch(SocketException) {
                    if(client!=null) client.Close();
                    Stop(); return;
                }
                if (clients.Count >= 32) { client.Close(); return; }
                clients.Add(client);
            }
            try {
                client.ReceiveTimeout = client.SendTimeout = 5000;
                using (var timeout = new Timer(delegate { client.Close(); },null,30000,Timeout.Infinite))
                    Serve(client.GetStream());
            } catch(IOException) {} catch(SocketException) {} catch(ObjectDisposedException) {}
              catch(UnauthorizedAccessException) {} catch(ArgumentException) {}
            finally { lock(gate) clients.Remove(client); client.Close(); }
        }
        void Headers(Stream stream,string status,string type,long size) {
            string rows = "HTTP/1.1 "+status+"\r\n"+Build.ResponseHeaders()+LocalProtection.Headers+"Connection: close\r\nDate: "+
                DateTime.UtcNow.ToString("R",System.Globalization.CultureInfo.InvariantCulture)+
                "\r\nContent-Type: "+type+"\r\nContent-Length: "+size+
                "\r\nX-Content-Type-Options: nosniff\r\nCross-Origin-Resource-Policy: same-origin\r\n"+
                (status.StartsWith("405") ? "Allow: GET, HEAD\r\n" : "")+"\r\n";
            byte[] data = Encoding.ASCII.GetBytes(rows);
            stream.Write(data,0,data.Length);
        }
        void Reject(Stream stream,string status) { Headers(stream,status,"text/plain",0); }
        void Serve(Stream stream) {
            var bytes = new byte[16384];
            int n=0;
            while(true) {
                if(n==bytes.Length) { Reject(stream,"431 Request Header Fields Too Large"); return; }
                int b=stream.ReadByte();
                if(b<0) return;
                bytes[n++]=(byte)b;
                if(n>=4 && bytes[n-4]==13 && bytes[n-3]==10 && bytes[n-2]==13 && b==10) break;
            }
            string[] lines=Encoding.ASCII.GetString(bytes,0,n-4).Split(new[]{"\r\n"},StringSplitOptions.None);
            string[] request=lines[0].Split(' ');
            if(request.Length!=3 || request[2]!="HTTP/1.1") { Reject(stream,"400 Bad Request"); return; }
            string host=null;
            for(int i=1;i<lines.Length;i++) {
                int k=lines[i].IndexOf(':');
                if(k<1) { Reject(stream,"400 Bad Request"); return; }
                if(String.Equals(lines[i].Substring(0,k).Trim(),"Host",StringComparison.OrdinalIgnoreCase)) {
                    if(host!=null) { Reject(stream,"400 Bad Request"); return; }
                    host=lines[i].Substring(k+1).Trim();
                }
            }
            if(host!="127.0.0.1:"+port) { Reject(stream,"403 Forbidden"); return; }
            if(request[0]!="GET" && request[0]!="HEAD") { Reject(stream,"405 Method Not Allowed"); return; }
            var current=live;
            if(current!=null && current.Report(request[1])) { Reject(stream,"204 No Content");return; }
            string file=null;
            string path=request[1].Split('?')[0];
            if (String.Equals(path, "/xp/PRN.json", StringComparison.Ordinal)) {
                byte[] layout = ReadPrnLayout();
                if (layout == null) {
                    WarnMissing(path);
                    Reject(stream,"404 Not Found");
                    return;
                }
                Headers(stream,"200 OK",Types[".json"],layout.Length);
                if (request[0]=="GET") stream.Write(layout,0,layout.Length);
                return;
            }
            foreach(string candidate in resourceMap.Candidates(path)) {
                try { file=Resolve(candidate); }
                catch(IOException) {} catch(UnauthorizedAccessException) {}
                if(file!=null) break;
                WarnMissing(candidate);
            }
            if(file==null) {
                if(path.StartsWith("/_blob/",StringComparison.Ordinal)) WarnMissing(path);
                Reject(stream,"404 Not Found"); return;
            }
            if(Path.GetExtension(file).Equals(".html",StringComparison.OrdinalIgnoreCase)) {
                if(!String.Equals(file,Path.Combine(root,"index.html"),StringComparison.OrdinalIgnoreCase)) {
                    Reject(stream,"403 Forbidden"); return;
                }
                byte[] page;
                try {
                    page=ProtectedHomepage(file);
                    if(current!=null && request[1]=="/"+current.Query)page=current.Add(page);
                }
                catch(InvalidOperationException) { Reject(stream,"503 Service Unavailable"); return; }
                Headers(stream,"200 OK",Types[".html"],page.Length);
                if(request[0]=="GET") stream.Write(page,0,page.Length);
                return;
            }
            if(Path.GetFileName(file).Equals("sw.js",StringComparison.OrdinalIgnoreCase)) {
                Reject(stream,"403 Forbidden"); return;
            }
            using(var input = File.OpenRead(file)) {
                Headers(stream,"200 OK",Types[Path.GetExtension(file)],input.Length);
                if(request[0]=="GET") input.CopyTo(stream);
            }
        }
        public void Stop() {
            lock(gate) {
                if(listener==null) return;
                var server=listener;
                listener=null;
                live=null;
                server.Stop();
                foreach(var client in clients) client.Close();
                clients.Clear();
            }
        }
        public void Dispose() { Stop(); }
    }
}
