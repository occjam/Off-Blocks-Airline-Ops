using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace OffBlocks {
    public sealed partial class ControlCentreWindow {
        private readonly List<FileSystemWatcher> resourceWatchers=new List<FileSystemWatcher>();
        private readonly CancellationTokenSource resourceLifetime=new CancellationTokenSource();
        private readonly long[] resourceChanges=new long[2];
        // Each column invalidates on the first event. Subsequent events extend
        // the wait without repeatedly repainting the table or filling the log.
        private readonly object[] resourceGates={new object(),new object()};
        private readonly bool[] resourceDirty=new bool[2];
        private readonly long[] settledChanges=new long[2];
        private const int QuietMilliseconds=500;
        private const int MaxQuietAttempts=20;
        private volatile bool resourceWatchLost;

        private string isolationIdentity;
        private string lastObservation;
        private string isolationProblem;
        private readonly SemaphoreSlim isolationGate=new SemaphoreSlim(1,1);

        // Serialize shared observations so a slow earlier read cannot overwrite a newer one.
        private async Task RefreshIsolationAsync(CancellationToken token) {
            await isolationGate.WaitAsync(token);
            try {
                string problem=null;
                string identity=await Task.Run(()=> {
                    try { return browser.InspectIsolation(out problem); }
                    catch(Exception) {
                        problem="Browser configuration could not be inspected.";
                        return "unavailable";
                    }
                },token);
                token.ThrowIfCancellationRequested();
                if(identity==lastObservation)return;
                bool initialized=problem==null && isolationProblem==null && browser.ExpectedCreation(lastObservation,identity,
                    owned[0]!=null && (pending[0]||playing[0]),owned[1]!=null && (pending[1]||playing[1]));
                lastObservation=identity;
                if(initialized)return;
                isolationIdentity=identity+"\n"+Guid.NewGuid().ToString("N");
                isolationProblem=problem;
                for(int j=0;j<2;j++)UpdateResourceIdentity(j);
            } finally { isolationGate.Release(); }
        }

        private bool observingIsolation;
        private async void ObserveIsolation(object sender,EventArgs args) {
            if(closed || isolationIdentity==null || observingIsolation)return;
            observingIsolation=true;
            try { await RefreshIsolationAsync(resourceLifetime.Token); }
            catch(OperationCanceledException) { if(!closed)throw; }
            finally { observingIsolation=false; }
        }

        private async Task<PreflightEvidence> VerifyIsolationAsync(LocalServer.EnvironmentId target,
            PreflightItem item,string revision) {
            if(item!=PreflightItem.BrowserIsolation)throw new ArgumentException("Unexpected check.");
            await RefreshIsolationAsync(VerificationToken(EnvironmentColumn(target)));
            if(isolationProblem!=null)return new PreflightEvidence(false,isolationProblem,revision);
            return new PreflightEvidence(false,
                "Offline inspection complete. Original and Development have separate Edge profile and cache "+
                "assignments. No redirection was detected in the checked folders or Edge policies."+
                Environment.NewLine+"Browser verification is still required to confirm active storage. No browser was launched.",
                revision,browserPending:true);
        }

        private void ConnectResourceChecks() {
            monitor.Tick+=ObserveIsolation;
            for(int j=0;j<2;j++) {
                RegisterPreflightCheck(targets[j],PreflightItem.BrowserIsolation,VerifyIsolationAsync);
                RegisterPreflightCheck(targets[j],PreflightItem.CloudProtection,VerifyProtectionOfflineAsync);
                RegisterPreflightCheck(targets[j],PreflightItem.LeaderboardProtection,VerifyProtectionOfflineAsync);
                RegisterPreflightCheck(targets[j],PreflightItem.ResourceMapping,VerifyResourcesAsync);
                RegisterPreflightCheck(targets[j],PreflightItem.SaveIsolation,VerifySaveOfflineAsync);
                UpdateResourceIdentity(j);
            }
            try {
                WatchResources(Path.GetDirectoryName(servers[0].GameRoot));
                WatchResources(Path.GetDirectoryName(servers[0].LayoutRoot));
                if(!syncUnavailable)WatchResources(ReleaseInfo.Store);
            } catch(IOException) { ResourceWatchFailed(); }
              catch(UnauthorizedAccessException) { ResourceWatchFailed(); }
              catch(ArgumentException) { ResourceWatchFailed(); }
        }

        private void UpdateResourceIdentity(int j) {
            var server=servers[j];
            SetPreflightConfiguration(targets[j],String.Join("\n",server.Build.Release.Manifest,
                server.GameRoot,server.LayoutRoot,isolationIdentity,Interlocked.Read(ref resourceChanges[j]).ToString()));
        }

        private async Task<bool> AwaitStableResourcesAsync(int j) {
            var token=VerificationToken(j);
            // Always wait once, even when a click precedes the first file notification.
            for(int attempt=0;attempt<MaxQuietAttempts;attempt++) {
                long observed=Interlocked.Read(ref resourceChanges[j]);
                await Task.Delay(QuietMilliseconds,token);
                lock(resourceGates[j]) {
                    if(closed || configurations[j]==null)return false;
                    if(observed!=resourceChanges[j])continue;
                    if(resourceDirty[j])UpdateResourceIdentity(j);
                    settledChanges[j]=observed;
                    resourceDirty[j]=false;
                    return true;
                }
            }
            PaintCheck((int)PreflightItem.ResourceMapping,j,PreflightState.Recheck,
                "Files are still changing. Wait for updates to finish, then select Verify again.");
            return false;
        }

        private async Task<PreflightEvidence> VerifyProtectionOfflineAsync(LocalServer.EnvironmentId target,
            PreflightItem item,string revision) {
            bool leaderboard=item==PreflightItem.LeaderboardProtection;
            if(!leaderboard && item!=PreflightItem.CloudProtection)throw new ArgumentException("Unexpected check.");
            int j=EnvironmentColumn(target);
            var server=servers[j];
            var token=VerificationToken(j);
            long before=settledChanges[j];
            if(before!=Interlocked.Read(ref resourceChanges[j]))
                return new PreflightEvidence(false,"Files changed before the offline review.",null);
            string problem=resourceWatchLost ? "File monitoring is unavailable. Reopen the Control Centre." :
                await Task.Run(()=>leaderboard ? server.LeaderboardOfflineProblem(target,token) :
                    server.CloudOfflineProblem(target,token),token);
            token.ThrowIfCancellationRequested();
            if(before!=Interlocked.Read(ref resourceChanges[j]))
                return new PreflightEvidence(false,"Files changed during the offline review.",null);
            if(resourceWatchLost)problem="File monitoring was interrupted. Reopen the Control Centre.";
            if(problem!=null)return new PreflightEvidence(false,problem,revision);
            if(leaderboard)return new PreflightEvidence(false,
                "Offline inspection complete. Ranking reads use the disabled local API. The score uploader "+
                "is inactive and the expected session and retry restrictions are present."+Environment.NewLine+
                "Browser verification is still required. No scores were read or submitted.",
                revision,browserPending:true);
            return new PreflightEvidence(false,
                "Offline inspection complete. The local page contains the expected sign-in, cloud API, "+
                "sync and navigation restrictions. The configured policy limits connections to this origin. "+
                "Local save code is present."+Environment.NewLine+
                "Browser verification is still required. No scripts ran, no requests were sent and no saves were accessed.",
                revision,browserPending:true);
        }

        private async Task<PreflightEvidence> VerifySaveOfflineAsync(LocalServer.EnvironmentId target,
            PreflightItem item,string revision) {
            if(item!=PreflightItem.SaveIsolation)throw new ArgumentException("Unexpected check.");
            int j=EnvironmentColumn(target);
            var token=VerificationToken(j);
            await RefreshIsolationAsync(token);
            if(configurations[j]!=revision)
                return new PreflightEvidence(false,"Storage configuration changed.",null);
            if(isolationProblem!=null)return new PreflightEvidence(false,isolationProblem,revision);
            if(servers[0].Address!="http://127.0.0.1:8080/" || servers[1].Address!="http://127.0.0.1:8081/")
                return new PreflightEvidence(false,"The two local save origins are missing or incorrectly assigned.",revision);
            if(resourceWatchLost)
                return new PreflightEvidence(false,"File monitoring is unavailable. Reopen the Control Centre.",revision);
            string problem=await Task.Run(()=>servers[j].SaveOfflineProblem(target,token),token);
            token.ThrowIfCancellationRequested();
            if(problem!=null)return new PreflightEvidence(false,problem,revision);
            return new PreflightEvidence(false,
                "Offline inspection complete. Both environments use the same save key names with separate "+
                "configured profiles and local addresses. The expected local save and restore code and cloud restrictions are present."+
                Environment.NewLine+"Browser verification is still required. Create disposable saves in both environments, "+
                "reopen each and confirm each sees only its own saves. This inspection did not access player saves.",
                revision,browserPending:true);
        }

        private async Task<PreflightEvidence> VerifyResourcesAsync(LocalServer.EnvironmentId target,
            PreflightItem item,string revision) {
            int j=EnvironmentColumn(target);
            var server=servers[j];
            var token=VerificationToken(j);
            long before=settledChanges[j];
            if(item!=PreflightItem.ResourceMapping)throw new ArgumentException("Unexpected check.");
            if(before!=Interlocked.Read(ref resourceChanges[j]))
                return new PreflightEvidence(false,"Resources changed before verification.",null);
            string problem=resourceWatchLost ? "Resource monitoring is unavailable. Check the folders and reopen the Control Centre." :
                await Task.Run(()=>server.ResourceProblem(target,token),token);
            // Allow delayed notifications from the end of the scan to arrive.
            await Task.Delay(QuietMilliseconds,token);
            token.ThrowIfCancellationRequested();
            if(before!=Interlocked.Read(ref resourceChanges[j]))
                return new PreflightEvidence(false,"Resources changed during verification.",null);
            if(resourceWatchLost)problem="Resource monitoring is unavailable. Check the folders and reopen the Control Centre.";
            return new PreflightEvidence(problem==null,problem ??
                "Offline "+server.Build.GameVersion+" check passed. Homepage, 4,007 airport records, local assets and PRN copy matched. "+
                "473 mapped paths resolved across 467 local addresses. Browser delivery was not tested."+
                Environment.NewLine+"Data quality warning: "+LocalServer.ReviewedBlankNames+
                " airport names are blank in the approved airport database. This does not block verification.",revision);
        }

        private void WatchResources(string folder) {
            if((File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)
                throw new IOException("Unexpected resource directory.");
            var watcher=new FileSystemWatcher(folder);
            resourceWatchers.Add(watcher);
            watcher.IncludeSubdirectories=true;
            watcher.NotifyFilter=NotifyFilters.DirectoryName|NotifyFilters.FileName|NotifyFilters.LastWrite|
                NotifyFilters.Size|NotifyFilters.Attributes;
            watcher.Changed+=ResourceChanged;
            watcher.Created+=ResourceChanged;
            watcher.Deleted+=ResourceChanged;
            watcher.Renamed+=delegate(object sender,RenamedEventArgs e) {
                EntryChanged(e.OldFullPath);
                EntryChanged(e.FullPath);
            };
            watcher.Error+=delegate {ResourceWatchFailed();};
            watcher.EnableRaisingEvents=true;
        }

        // A create, removal or rename may also cause a delayed Changed event
        // for the enclosing directory. Match one such event to the exact state
        // already observed when invalidating the child. Never suppress file events.
        private sealed class ParentStamp {
            internal DateTime Created,Written;
            internal FileAttributes Attributes;
            internal long Observed;
        }
        private readonly Dictionary<string,ParentStamp> pendingParents =
            new Dictionary<string,ParentStamp>(StringComparer.OrdinalIgnoreCase);
        private static readonly long ParentWindow=2L*Stopwatch.Frequency;

        private static ParentStamp ReadParentStamp(string path) {
            try {
                var folder=new DirectoryInfo(path);
                folder.Refresh();
                if(!folder.Exists || (folder.Attributes & FileAttributes.ReparsePoint)!=0)return null;
                return new ParentStamp { Created=folder.CreationTimeUtc, Written=folder.LastWriteTimeUtc,
                    Attributes=folder.Attributes, Observed=Stopwatch.GetTimestamp() };
            } catch(IOException) { return null; }
              catch(UnauthorizedAccessException) { return null; }
              catch(System.Security.SecurityException) { return null; }
        }

        private void EntryChanged(string path) {
            string parent=Path.GetDirectoryName(path);
            lock(pendingParents) {
                pendingParents.Remove(path);
                if(!String.IsNullOrEmpty(parent)) {
                    pendingParents.Remove(parent);
                    var stamp=ReadParentStamp(parent);
                    // If the cache fills during a large operation, favour an extra recheck.
                    if(pendingParents.Count>=256)pendingParents.Clear();
                    if(stamp!=null)pendingParents[parent]=stamp;
                }
            }
            MarkResourceChange(path);
        }

        private void ResourceChanged(object sender,FileSystemEventArgs e) {
            if(e.ChangeType!=WatcherChangeTypes.Changed) {
                EntryChanged(e.FullPath);
                return;
            }
            lock(pendingParents) {
                ParentStamp prior;
                if(pendingParents.TryGetValue(e.FullPath,out prior)) {
                    pendingParents.Remove(e.FullPath);
                    var current=ReadParentStamp(e.FullPath);
                    if(current!=null && current.Observed-prior.Observed<=ParentWindow &&
                       current.Created==prior.Created && current.Written==prior.Written &&
                       current.Attributes==prior.Attributes)return;
                }
            }
            MarkResourceChange(e.FullPath);
        }

        private static bool WithinResourceRoot(string path,string folder) {
            return String.Equals(path,folder,StringComparison.OrdinalIgnoreCase) ||
                path.StartsWith(folder+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase);
        }

        private void MarkResourceChange(string path) {
            for(int j=0;j<2;j++) {
                var server=servers[j];
                if(String.Equals(path,server.InventoryPath,StringComparison.OrdinalIgnoreCase) ||
                    WithinResourceRoot(path,server.GameRoot) || WithinResourceRoot(path,server.LayoutRoot))
                    QueueResourceChange(j);
            }
        }

        private void ResourceWatchFailed() {
            resourceWatchLost=true;
            lock(pendingParents)pendingParents.Clear();
            QueueResourceChange(0);
            QueueResourceChange(1);
        }

        private void QueueResourceChange(int j) {
            lock(resourceGates[j]) {
                Interlocked.Increment(ref resourceChanges[j]);
                if(resourceDirty[j])return;
                resourceDirty[j]=true;
            }
            if(Dispatcher.HasShutdownStarted)return;
            Dispatcher.BeginInvoke(new Action(delegate {
                lock(resourceGates[j]) {
                    if(!closed && resourceDirty[j] && configurations[j]!=null)UpdateResourceIdentity(j);
                }
            }));
        }

        private void DisposeResourceWatchers() {
            resourceLifetime.Cancel();
            foreach(var watcher in resourceWatchers)watcher.Dispose();
            resourceWatchers.Clear();
            resourceLifetime.Dispose();
        }
    }
}

