using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace OffBlocks {
    public sealed partial class ControlCentreWindow {
        private readonly Process[] owned=new Process[2];
        private readonly string[] passedRevision=new string[2];
        private readonly bool[] playing=new bool[2];
        private readonly int[] launchGeneration=new int[2];

        private bool LaunchAllowed(int j) {
            if(updating || closed || verifying[j] || resourceWatchLost || isolationProblem!=null ||
               configurations[j]==null || passedRevision[j]!=configurations[j])return false;
            lock(resourceGates[j]) {
                if(resourceDirty[j] || settledChanges[j]!=resourceChanges[j])return false;
                for(int i=0;i<5;i++)if(indicators[i,j].State!=PreflightState.Passed)return false;
                return true;
            }
        }

        private static string Failure(string result) {
            switch(result) {
                case "storage":return "The disposable airline could not be saved and reloaded.";
                case "cloud":return "Cloud access restrictions failed.";
                case "board":return "The offline leaderboard did not respond as expected.";
                case "resource":return "The airport table did not load.";
                case "wrong":return "The browser identity differs from Edge.";
                case "timeout":return "Edge did not confirm startup within 50 seconds.";
                case "exited":return "Edge closed before startup finished. Close any other window using this test profile.";
                default:return "Edge could not confirm the protected game page.";
            }
        }
        private async Task<string> AwaitPage(int j,LocalServer.LiveSession run,int generation,CancellationToken token) {
            var clock=Stopwatch.StartNew();
            while(clock.ElapsedMilliseconds<50000) {
                token.ThrowIfCancellationRequested();
                if(closed || generation!=launchGeneration[j])return "cancelled";
                if(run.Probe && run.Result!=null)return run.Result;
                if(owned[j]==null || owned[j].HasExited || !servers[j].Running)return "exited";
                if(run.Result!=null)return run.Result;
                await Task.Delay(125,token);
            }
            return "timeout";
        }

        // Only the process handle returned by this window is eligible for shutdown.
        private void ReleaseGame(int j) {
            launchGeneration[j]++;
            var process=owned[j];
            bool game=playing[j] || pending[j];
            playing[j]=false;pending[j]=false;
            if(process!=null) {
                try {
                    if(!process.HasExited) {
                        if(game) { process.Refresh();process.CloseMainWindow(); }
                        if(!process.WaitForExit(game?2500:500)) {
                            process.Kill();process.WaitForExit(1500);
                        }
                    }
                } catch(InvalidOperationException) { }
                  catch(System.ComponentModel.Win32Exception) { errors[j]="Could not close the managed Edge instance."; }
                finally { process.Dispose();owned[j]=null; }
            }
            servers[j].Stop();
        }

        private static void RemoveProbe(string folder) {
            if(!Directory.Exists(folder))return;
            var d=new DirectoryInfo(folder);
            if((d.Attributes&FileAttributes.ReparsePoint)!=0)return;
            foreach(var item in d.GetFileSystemInfos()) {
                if((item.Attributes&FileAttributes.ReparsePoint)!=0)continue;
                if(item is DirectoryInfo)RemoveProbe(item.FullName);
                else item.Delete();
            }
            d.Delete(false);
        }

        private async Task<bool> CheckInEdge(int j,long revision,CancellationToken token) {
            errors[j]=null;
            var session=sessions[j];
            string path=session.ProfilePath;
            var uniqueRoot=new DirectoryInfo(path);
            string result="error";
            bool created=false;
            try {
                if(uniqueRoot.Exists)throw new IOException();
                var run=servers[j].StartSession(true);
                owned[j]=browser.Launch(targets[j],run,path);
                created=true;
                result=await AwaitPage(j,run,launchGeneration[j],token);
                if(result=="saved") {
                    SessionLog(j,"Guest saved and reloaded. Checking persistence after closing Edge.");
                    var first=owned[j];
                    for(int k=0;k<60 && !first.HasExited;k++)await Task.Delay(125,token);
                    if(!first.HasExited)throw new IOException("Verification browser still running.");
                    first.Dispose();owned[j]=null;
                    await Task.Delay(800,token);
                    if(closed || revision!=revisions[j])return false;
                    run.Result=null;run.Reopening=true;
                    owned[j]=browser.Launch(targets[j],run,path,true);
                    result=await AwaitPage(j,run,launchGeneration[j],token);
                }
            } catch(OperationCanceledException) { throw; }
              catch(Exception e) { SessionLog(j,"Startup failed ("+e.GetType().Name+").");result="startup"; }
            finally {
                ReleaseGame(j);
                if(created) {
                    try {
                        var container=uniqueRoot.Parent;
                        if((container.Attributes&FileAttributes.ReparsePoint)==0)RemoveProbe(uniqueRoot.FullName);
                    }
                    catch(Exception) { SessionLog(j,"Temporary profile cleanup incomplete."); }
                }
            }
            token.ThrowIfCancellationRequested();
            await RefreshIsolationAsync(token);
            if(closed || revisions[j]!=revision || isolationProblem!=null || resourceWatchLost)return false;
            lock(resourceGates[j]) {
                if(resourceDirty[j] || settledChanges[j]!=resourceChanges[j])return false;
                if(result!="restored") {
                    int row=result=="storage"?4:result=="board"?2:result=="cloud"?1:result=="resource"?3:0;
                    string reason=result=="startup"?"Check the local port, Edge installation and profile permissions.":Failure(result);
                    PaintCheck(row,j,PreflightState.Failed,reason);
                    SessionLog(j,reason);return false;
                }
                string[] evidence={
                    "Edge loaded the correct local origin in a fresh verification profile. Separate game profile and cache assignments checked.",
                    "The Edge session had no cloud identity. Save retrieval, deletion and both upload modes were disabled.",
                    "Ranking requests were rejected and the offline Retry control appeared.",
                    "The reviewed inventory matched and Edge loaded all 4,007 airport records. Some airport names are blank.",
                    "A unique disposable guest airline survived page reload and a full Edge restart. Your persistent game profile was not used."
                };
                for(int i=0;i<5;i++)PaintCheck(i,j,PreflightState.Passed,evidence[i]+Environment.NewLine+"Live session "+session.Id);
                passedRevision[j]=configurations[j];
                return true;
            }
        }
    }
}
