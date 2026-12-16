using System;
using System.Windows;
using System.Windows.Threading;

namespace OffBlocks {
    public sealed partial class ControlCentreWindow {
        private readonly LocalServer.EnvironmentId[] targets = {
            LocalServer.EnvironmentId.Original, LocalServer.EnvironmentId.Development
        };
        private readonly LocalServer[] servers = new LocalServer[2];
        private readonly BrowserManager browser = new BrowserManager();
        private readonly DispatcherTimer monitor = new DispatcherTimer();
        private readonly bool[] pending = new bool[2];
        
        private readonly string[] errors = new string[2];
        private bool closed;

        private void ConnectControls() {
            for (int i=0;i<2;i++) {
                int slot=i;
                Versions[i].Text=servers[i].Build.GameVersion;
                LaunchButtons[i].Click += delegate { RequestLaunch(slot); };
                StopButtons[i].Click += delegate {
                    CancelVerification(slot,"Stopped by user.");
                    StopOne(slot);
                    RefreshServers();
                };
            }
            ConnectPanels();
            ConnectResourceChecks();
            Toolbar[3].Click += delegate {
                if(syncCancel!=null)syncCancel.Cancel();
                for(int j=0;j<2;j++) {
                    launchGeneration[j]++;
                    CancelVerification(j,"Emergency stop requested.");
                }
                StopOne(0); StopOne(1);
                RefreshServers();
            };
            monitor.Interval=TimeSpan.FromSeconds(1);
            monitor.Tick += delegate { RefreshServers(); };
            Loaded += delegate { if (!closed) monitor.Start(); };
            Closed += delegate {
                closed=true;
                monitor.Stop();
                for(int j=0;j<2;j++)CancelVerification(j,"Window closed.");
                ReleaseGame(0);ReleaseGame(1);DisposeResourceWatchers();
                try { servers[0].Dispose(); }
                finally { servers[1].Dispose(); }
            };
            RefreshServers();
        }

        private void RefreshServers() {
            if (closed) return;
            bool any=false;
            for (int i=0;i<2;i++) {
                if(playing[i] && (!servers[i].Running || owned[i]==null || owned[i].HasExited || !LaunchAllowed(i))) {
                    ReleaseGame(i);Record(i,"Local game closed or configuration changed.");RefreshVerification(i);
                }
                bool running=playing[i] && servers[i].Running;
                bool failed=errors[i]!=null;
                bool ready=LaunchAllowed(i);
                string status=pending[i]?"Starting":running?"Running":verifying[i]?"Checking":failed?"Error":ready?"Ready":"Stopped";

                ServerStatus[i].Text=status;
                ServerStatus[i].Foreground=Ink(failed?"#FF9090":running||ready?Teal:Muted);
                ServerStatus[i].ToolTip=errors[i] ?? servers[i].Address;
                LaunchButtons[i].IsEnabled=ready && !pending[i] && !running;
                LaunchButtons[i].ToolTip=running?"Game already running":pending[i]?"Starting Edge":ready?
                    "Launch "+servers[i].Build.EnvironmentName:"Select Verify to run local and live Edge checks.";
                bool checking=sessions[i]!=null && !sessions[i].Stop.IsCancellationRequested;
                StopButtons[i].IsEnabled=checking || running || pending[i];
                StopButtons[i].ToolTip=checking?"Cancel this verification":"Close this game and stop its local server";
                any |= StopButtons[i].IsEnabled;
            }
            launchHint.Text=playing[0] || playing[1]?"Local saves only. Use Stop to close a game or Emergency stop to close both.":
                pending[0] || pending[1]?"Opening the game in its own Edge profile…":
                verifying[0] || verifying[1]?"Checking local files and testing a disposable airline in Edge…":
                LaunchAllowed(0) || LaunchAllowed(1)?"Select Launch on a ready game. Original and Development keep separate local saves.":
                "Select Verify to check a game in Edge. Select a status for details.";
            Toolbar[3].IsEnabled=any || updating;
            Toolbar[3].ToolTip="Stop both games and cancel verification";
        }

        private async void RequestLaunch(int i) {
            if(!LaunchAllowed(i) || pending[i] || servers[i].Running)return;
            int generation=++launchGeneration[i];
            pending[i]=true;errors[i]=null;
            RefreshVerification(i);RefreshServers();
            try {
                var token=resourceLifetime.Token;
                await RefreshIsolationAsync(token);
                if(generation!=launchGeneration[i] || !LaunchAllowed(i))return;
                var run=servers[i].StartSession(false);
                owned[i]=browser.Launch(targets[i],run,null);
                string result=await AwaitPage(i,run,generation,token);
                if(generation!=launchGeneration[i] || closed)return;
                if(result!="ready")throw new InvalidOperationException(Failure(result));
                await RefreshIsolationAsync(token);
                if(closed || generation!=launchGeneration[i])return;
                if(!LaunchAllowed(i))
                    throw new InvalidOperationException("Configuration changed during startup.");
                playing[i]=true;
                Record(i,"Game ready in Edge. Local saves only.");
            } catch(OperationCanceledException) {
                return;
            } catch(Exception e) {
                if(closed || generation!=launchGeneration[i])return;
                RecordStartupFailure(i,e,servers[i].Running);
                errors[i]=e is InvalidOperationException?e.Message:"Check the local port and Edge profile permissions.";
                passedRevision[i]=null;
                PaintCheck(0,i,PreflightState.Failed,errors[i]);
            } finally {
                if(!closed && generation==launchGeneration[i]) {
                    if(!playing[i])ReleaseGame(i);
                    pending[i]=false;
                    RefreshVerification(i);RefreshServers();
                }
            }
        }

        private void StopOne(int i) {
            if(closed || verifying[i])return;
            errors[i]=null;
            ReleaseGame(i);
            Record(i,"Managed game stopped.");
            RefreshVerification(i);RefreshServers();
        }
    }
}
