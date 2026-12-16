using System;
using System.Diagnostics;
using System.IO;
using Microsoft.Win32;
using OffBlocks;

namespace OffBlocks {
    // All browser launches use a dedicated directory and a local session.
    public sealed class BrowserManager {
        internal string DevelopmentName="Development";
        private readonly string root;
        private readonly string edge;

        public BrowserManager() {
            string folder = Path.GetDirectoryName(typeof(BrowserManager).Assembly.Location);
            root = Path.GetFullPath(Path.Combine(folder, "..", "..", "Browser Profiles"));
            edge = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                                "Microsoft", "Edge", "Application", "msedge.exe");
        }

        private static void RequireDirectory(string path) {
            for (DirectoryInfo dir = new DirectoryInfo(path); dir != null; dir = dir.Parent) {
                if (!dir.Exists || (dir.Attributes & FileAttributes.ReparsePoint) != 0)
                    throw new IOException("Missing or redirected browser directory. Launch cancelled.");
            }
        }

        private static void CheckPolicy() {
            foreach (RegistryHive hive in new [] {RegistryHive.LocalMachine, RegistryHive.CurrentUser})
            foreach (RegistryView view in new [] {RegistryView.Registry64, RegistryView.Registry32}) {
                using (var key = RegistryKey.OpenBaseKey(hive, view))
                using (var policy = key.OpenSubKey(@"SOFTWARE\Policies\Microsoft\Edge")) {
                    if (policy == null) continue;
                    foreach (string setting in new [] {"UserDataDir", "DiskCacheDir", "RoamingProfileLocation"})
                        if (policy.GetValue(setting) != null)
                            throw new InvalidOperationException("Edge policy may redirect test data. Launch cancelled.");
                }
            }
        }

        private ProcessStartInfo Prepare(LocalServer.EnvironmentId target,string disposable=null) {
            if (target != LocalServer.EnvironmentId.Original && target != LocalServer.EnvironmentId.Development)
                throw new ArgumentOutOfRangeException("target");
            bool original = target == LocalServer.EnvironmentId.Original;
            string data = disposable ?? Path.Combine(root, original ? "Original" : DevelopmentName);
            RequireDirectory(data);
            foreach (string child in new [] {"Default", "Cache"}) {
                string path = Path.Combine(data, child);
                if (Directory.Exists(path)) RequireDirectory(path);
                else if (File.Exists(path)) throw new IOException("Invalid profile layout.");
            }
            CheckPolicy();
            if (!File.Exists(edge)) throw new FileNotFoundException("Microsoft Edge is unavailable.", edge);
            string url = original ? "http://127.0.0.1:8080/" : "http://127.0.0.1:8081/";
            return new ProcessStartInfo {
                FileName = edge,
                UseShellExecute = false,
                WorkingDirectory = data,
                Arguments = "--user-data-dir=\"" + data + "\" --profile-directory=Default " +
                            "--disk-cache-dir=\"" + Path.Combine(data, "Cache") + "\" " +
                            "--edge-skip-compat-layer-relaunch --no-first-run --no-default-browser-check --disable-sync --disable-background-mode " +
                            "--disable-background-networking --disable-extensions --disable-component-update " +
                            "--proxy-server=http://127.0.0.1:1 --proxy-bypass-list=127.0.0.1 " +
                            "\"--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1\" --new-window " + url
            };
        }

        // Read directory metadata only. Edge creates optional children on first use.
        private static void StampDirectory(System.Text.StringBuilder stamp,string path) {
            stamp.AppendLine(path);
            FileAttributes attributes;
            try { attributes=File.GetAttributes(path); }
            catch(FileNotFoundException) { stamp.AppendLine("absent"); return; }
            catch(DirectoryNotFoundException) { stamp.AppendLine("absent"); return; }
            if((attributes & (FileAttributes.Directory|FileAttributes.ReparsePoint))!=FileAttributes.Directory)
                throw new IOException("Invalid or redirected storage.");
            stamp.AppendLine(Directory.GetCreationTimeUtc(path).Ticks.ToString());
        }

        // Edge creates optional directories on first use and rotates Session Storage
        // at startup. All paths are still checked for redirection on each scan.
        // A replacement of persistent Local Storage always requires verification.
        internal bool ExpectedCreation(string before,string after,bool original,bool development) {
            if(before==null || (!original && !development))return false;
            var a=before.Split('\n');var b=after.Split('\n');
            if(a.Length!=b.Length)return false;
            for(int i=0;i<a.Length;i++) {
                if(a[i]==b[i])continue;
                long stamp;
                if(i==0)return false;
                bool session=a[i-1].TrimEnd().EndsWith(@"\Default\Session Storage",StringComparison.OrdinalIgnoreCase);
                if(!session && (a[i].TrimEnd()!="absent" || !long.TryParse(b[i],out stamp) || stamp<=0))return false;
                if(original && a[i-1].StartsWith(Path.Combine(root,"Original")+"\\",StringComparison.OrdinalIgnoreCase))continue;
                if(development && a[i-1].StartsWith(Path.Combine(root,DevelopmentName)+"\\",StringComparison.OrdinalIgnoreCase))continue;
                return false;
            }
            return true;
        }

        public string InspectIsolation(out string problem) {
            var stamp=new System.Text.StringBuilder("Edge isolation v1\n");
            problem=null;
            try {
                RequireDirectory(root);
                foreach(var id in new[]{LocalServer.EnvironmentId.Original,LocalServer.EnvironmentId.Development}) {
                    // Prepare constructs the command only. Never start the process here.
                    var plan=Prepare(id);
                    string data=Path.Combine(root,id==LocalServer.EnvironmentId.Original?"Original":DevelopmentName);
                    string profile=Path.Combine(data,"Default");
                    string cache=Path.Combine(data,"Cache");
                    string origin=id==LocalServer.EnvironmentId.Original?"http://127.0.0.1:8080/":"http://127.0.0.1:8081/";
                    if(!plan.Arguments.EndsWith(" --new-window "+origin,StringComparison.Ordinal)) {
                        problem="The browser destination differs from the assigned local save origin.";
                        return stamp.AppendLine(problem).ToString();
                    }
                    string expected="--user-data-dir=\""+data+"\" --profile-directory=Default "+
                        "--disk-cache-dir=\""+cache+"\" ";
                    if(!String.Equals(plan.WorkingDirectory,data,StringComparison.OrdinalIgnoreCase) ||
                       !plan.Arguments.StartsWith(expected,StringComparison.Ordinal) ||
                       plan.Arguments.IndexOf("--user-data-dir=",expected.Length,StringComparison.Ordinal)>=0 ||
                       plan.Arguments.IndexOf("--profile-directory=",expected.Length,StringComparison.Ordinal)>=0 ||
                       plan.Arguments.IndexOf("--disk-cache-dir=",expected.Length,StringComparison.Ordinal)>=0)
                        throw new InvalidOperationException("Unexpected profile assignment.");
                    stamp.AppendLine(plan.FileName).AppendLine(plan.Arguments);
                    stamp.AppendLine(File.GetLastWriteTimeUtc(plan.FileName).Ticks.ToString());
                    StampDirectory(stamp,data);
                    StampDirectory(stamp,cache);
                    StampDirectory(stamp,profile);
                    foreach(string child in new[]{"Local Storage","IndexedDB","Session Storage","Service Worker","Network","Cache"})
                        StampDirectory(stamp,Path.Combine(profile,child));
                    StampDirectory(stamp,Path.Combine(profile,"Local Storage","leveldb"));
                }
            } catch(FileNotFoundException) {
                problem="The configured Microsoft Edge installation could not be found.";
            } catch(InvalidOperationException) {
                problem="An Edge policy or profile assignment may redirect test storage.";
            } catch(IOException) {
                problem="A browser folder is missing, inaccessible or redirected. Check both test environments.";
            } catch(UnauthorizedAccessException) {
                problem="Access to browser settings or test folder metadata was denied.";
            } catch(System.Security.SecurityException) {
                problem="Browser settings could not be inspected safely.";
            }
            return stamp.AppendLine(problem ?? "configured").ToString();
        }

        internal Process Launch(LocalServer.EnvironmentId target,LocalServer.LiveSession session,string temporary,bool reopen=false) {
            if(session.Probe!=(temporary!=null))throw new InvalidOperationException("Unexpected session type.");
            string issue;InspectIsolation(out issue);
            if(issue!=null)throw new InvalidOperationException(issue);
            if(temporary!=null) {
                if(!reopen) {
                    if(Directory.Exists(temporary))throw new IOException("Verification profile already exists.");
                    RequireDirectory(Path.GetDirectoryName(root));
                    var parent=new DirectoryInfo(temporary).Parent;
                    if(parent.Exists)RequireDirectory(parent.FullName);
                    Directory.CreateDirectory(temporary);
                }
                RequireDirectory(temporary);
                if(reopen) {
                    RequireDirectory(Path.Combine(temporary,"Default","Local Storage","leveldb"));
                    RequireDirectory(Path.Combine(temporary,"Cache"));
                }
            }
            var plan=Prepare(target,temporary);
            if(temporary!=null)plan.Arguments="--headless --disable-gpu "+plan.Arguments;
            else {
                int index=plan.Arguments.LastIndexOf("--new-window ",StringComparison.Ordinal);
                plan.Arguments=plan.Arguments.Substring(0,index)+"--app="+plan.Arguments.Substring(index+13);
            }
            plan.Arguments+=session.Query;
            Process process = Process.Start(plan);
            if (process == null) throw new InvalidOperationException("Unable to start the designated Edge instance.");
            return process;
        }
    }
}

