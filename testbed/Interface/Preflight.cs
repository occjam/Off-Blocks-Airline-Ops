using System;
using System.Threading.Tasks;
using System.Security.Cryptography;
using System.Text;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;

namespace OffBlocks {
    internal enum PreflightItem {
        BrowserIsolation, CloudProtection, LeaderboardProtection, ResourceMapping, SaveIsolation
    }
    internal enum PreflightState { Unverified, Checking, Passed, Failed, Recheck }
    internal delegate Task<PreflightEvidence> PreflightVerifier(
        LocalServer.EnvironmentId target,PreflightItem item,string configuration);

    // Runtime verifiers must provide explicit evidence for the current configuration.
    // The UI never infers a pass from a server starting or a component being installed.
    internal sealed class PreflightEvidence {
        internal readonly bool Passed;
        internal readonly bool BrowserPending;
        internal readonly string Summary;
        internal readonly string Configuration;
        internal PreflightEvidence(bool passed,string summary,string configuration,bool browserPending=false) {
            Passed=passed; Summary=summary; Configuration=configuration;
            BrowserPending=browserPending;
        }
    }

    public sealed partial class ControlCentreWindow {
        private static readonly string[] StatusNames={
            "Not verified","Checking","Passed","Failed","Recheck required"
        };
        private static readonly string[] StatusColours={
            Muted,"#FFDB69","#55DDA4","#FF9090","#FFAC5C"
        };
        private static readonly string[] Requirements={
            "Confirm the active browser uses its designated test profile and cache.",
            "Confirm sign-in, cloud reads, uploads and deletion are blocked.",
            "Confirm leaderboard reads and submissions are blocked.",
            "Confirm mapped aircraft and airport resources resolve to local files.",
            "Confirm disposable saves persist only in the intended test environment."
        };
        private sealed class Indicator {
            internal bool BrowserPending;
            internal PreflightState State;
            internal string Title;
            internal string Name;
            internal string Details;
            internal Ellipse Dot;
            internal StackPanel Row;
            internal long Generation;
        }
        private readonly Indicator[,] indicators=new Indicator[5,2];
        private readonly string[] configurations=new string[2];
        private readonly Button[] verifyButtons=new Button[2];
        private readonly TextBlock[] verifyLabels=new TextBlock[2];
        private readonly PreflightVerifier[,] approvedChecks=new PreflightVerifier[5,2];
        private readonly bool[] verifying=new bool[2];
        private readonly long[] revisions=new long[2];
        private static readonly string[] Remedies={
            "Review the assigned test profile and cache before retrying.",
            "Review the local sign-in and cloud restrictions before retrying.",
            "Review the restrictions on rankings and submissions before retrying.",
            "Check the local resource inventory and compatibility files before retrying.",
            "Review both test storage locations before retrying."
        };

        private FrameworkElement VerificationHeader(int j) {
            var row=Row();
            row.Children.Add(Heading(Area(j),16));
            var button=Control("Verify",null,textSize:14);
            var content=(StackPanel)button.Content;
            verifyLabels[j]=(TextBlock)content.Children[0];
            verifyButtons[j]=button;
            button.Width=68;button.Height=30;button.Margin=new Thickness(8,0,0,0);
            button.Click+=async delegate { await VerifyEnvironmentAsync(j); };
            RefreshVerification(j);
            row.Children.Add(button);
            return row;
        }

        private void RefreshVerification(int j,int step=0,int total=0) {
            int count=0;
            for(int i=0;i<5;i++)if(approvedChecks[i,j]!=null)count++;
            var button=verifyButtons[j];
            bool ready=!updating && count>0 && configurations[j]!=null && !verifying[j] && !closed && !playing[j] && !pending[j];
            string progress=step+" / "+total;
            verifyLabels[j].Text=verifying[j]?progress:"Verify";
            verifyLabels[j].Foreground=Ink(verifying[j]?StatusColours[1]:ready?Teal:Muted);
            button.IsEnabled=ready;
            string help=verifying[j]?"Checking "+progress:
                count==0?"No verification routines are enabled in this build.":
                configurations[j]==null?"Waiting for a current configuration.":
                "Run "+count+" checks and a live Edge test using a disposable airline.";
            button.ToolTip=help;
            AutomationProperties.SetName(button,"Verify "+Area(j));
            AutomationProperties.SetHelpText(button,help);
        }

        // Only explicitly registered checks run when the user selects Verify.
        internal void RegisterPreflightCheck(LocalServer.EnvironmentId target,PreflightItem item,
            PreflightVerifier verifier) {
            Dispatcher.VerifyAccess();
            int j=EnvironmentColumn(target),i=(int)item;
            if(i<0 || i>=5)throw new ArgumentOutOfRangeException("item");
            if(verifying[j])throw new InvalidOperationException("Verification is in progress.");
            if(approvedChecks[i,j]==verifier)return;
            approvedChecks[i,j]=verifier;
            SetPreflightConfiguration(target,null);
            RefreshVerification(j);
        }

        private async Task VerifyEnvironmentAsync(int j) {
            Dispatcher.VerifyAccess();
            if(closed || verifying[j] || playing[j] || pending[j] || configurations[j]==null)return;
            passedRevision[j]=null;
            int total=0,step=0;
            for(int i=0;i<5;i++)if(approvedChecks[i,j]!=null)total++;
            if(total==0)return;
            try { sessions[j]=new VerificationSession(targets[j],resourceLifetime.Token); }
            catch(Exception) {
                Record(j,"Could not initialize offline verification.");
                PaintCheck(0,j,PreflightState.Failed,"Unable to reserve a temporary profile path.");
                return;
            }
            verifying[j]=true;
            var token=VerificationToken(j);
            string outcome=null;
            try {
                SessionLog(j,"Started. Five-minute timeout. Gameplay locked.");
                RefreshServers();
                if(approvedChecks[(int)PreflightItem.ResourceMapping,j]!=null) {
                    RefreshVerification(j,0,total);
                    verifyLabels[j].Text="Waiting";
                    verifyButtons[j].ToolTip="Waiting for local file changes to settle.";
                    AutomationProperties.SetHelpText(verifyButtons[j],"Waiting for local file changes to settle.");
                    if(!await AwaitStableResourcesAsync(j))return;
                }
                if(approvedChecks[(int)PreflightItem.BrowserIsolation,j]!=null)await RefreshIsolationAsync(token);
                long revision=revisions[j];
                for(int i=0;i<5;i++) {
                    token.ThrowIfCancellationRequested();
                    if(closed || revision!=revisions[j])return;
                    var check=approvedChecks[i,j];
                    if(check==null)continue;
                    RefreshVerification(j,++step,total);
                    await RunPreflightItemAsync(targets[j],(PreflightItem)i,check);
                    token.ThrowIfCancellationRequested();
                    if(closed || revision!=revisions[j])return;
                    var cell=indicators[i,j];
                    SessionLog(j,cell.Name+" - "+(cell.BrowserPending?"Browser verification pending":StatusNames[(int)cell.State]));
                    if(cell.State!=PreflightState.Passed && !cell.BrowserPending) {
                        outcome="Stopped at "+cell.Name+".";
                        return;
                    }
                }
                verifyLabels[j].Text="Edge";
                verifyButtons[j].ToolTip="Testing a disposable guest airline in Edge.";
                SessionLog(j,"Starting live Edge verification.");
                if(await CheckInEdge(j,revision,token))outcome="Live verification passed. Ready to launch.";
                else if(revision==revisions[j] && !closed)outcome="Live verification did not pass.";
            } catch(OperationCanceledException) {
                if(!token.IsCancellationRequested && !closed)throw;
            } finally {
                EndVerification(j,outcome ?? "Verification interrupted.",outcome==null);
            }
        }

        private FrameworkElement CheckCell(int i,int j,string name,TextBlock label) {
            var row=(StackPanel)Status(label,false);
            var cell=new Indicator {
                Row=row, Dot=(Ellipse)row.Children[0],Name=name,
                Title=(j==0?"Baseline":"Development")+" / "+name
            };
            indicators[i,j]=cell;
            row.Background=Brushes.Transparent;
            row.Focusable=true;
            row.Cursor=Cursors.Hand;
            row.MouseLeftButtonUp+=delegate { ShowCheck(cell); };
            row.KeyDown+=(sender,e)=>{
                if(e.Key==Key.Enter || e.Key==Key.Space){e.Handled=true;ShowCheck(cell);}
            };
            PaintCheck(i,j,PreflightState.Unverified,"No verification has been run.");
            return row;
        }

        private void ShowCheck(Indicator cell) {
            MessageBox.Show(this,StatusNames[(int)cell.State]+Environment.NewLine+
                Environment.NewLine+cell.Details,cell.Title,MessageBoxButton.OK,
                cell.State==PreflightState.Failed?MessageBoxImage.Warning:MessageBoxImage.Information);
        }

        private void PaintCheck(int i,int j,PreflightState state,string summary) {
            Dispatcher.VerifyAccess();
            var cell=indicators[i,j];
            int k=(int)state;
            var label=CheckStatus[i,j];
            var build=servers[j].Build;
            string identity=configurations[j];
            string stamp=DateTime.UtcNow.ToString("u");
            // Log only fixed labels and state names, never verifier output or profile data.
            if(cell.Details!=null && cell.State!=state)
                Record(j,cell.Name+" - "+StatusNames[k]);
            cell.State=state;
            cell.BrowserPending=false;
            cell.Details=String.Join(Environment.NewLine,Requirements[i],"",summary,
                "Game "+build.GameVersion+" | "+build.BuildId,
                "Configuration "+(identity==null?"not established":identity.Substring(0,12)),
                "Status updated "+stamp);
            if((i==4 || i==0) && build.Release.IsBase)cell.Details+=Environment.NewLine+Environment.NewLine+
                "v432 reference test (4989b88e): both Edge profiles reopened independently. "+
                "Deleting the Development test airline preserved Original. This earlier test does not unlock play.";
            if(state==PreflightState.Failed)cell.Details+=Environment.NewLine+Remedies[i];
            if(state==PreflightState.Recheck)cell.Details+=Environment.NewLine+"Verify again before relying on this result.";
            label.Text=StatusNames[k];
            label.Foreground=Ink(StatusColours[k]);
            cell.Dot.Stroke=label.Foreground;
            cell.Dot.Fill=state==PreflightState.Unverified ? Brushes.Transparent : label.Foreground;
            cell.Row.ToolTip=cell.Details;
            string accessible=cell.Title+", "+label.Text;
            AutomationProperties.SetName(label,accessible);
            AutomationProperties.SetName(cell.Row,accessible);
            AutomationProperties.SetHelpText(cell.Row,cell.Details);
        }

        private int EnvironmentColumn(LocalServer.EnvironmentId target) {
            int j=Array.IndexOf(targets,target);
            if(j<0) throw new ArgumentOutOfRangeException("target");
            return j;
        }

        // Use this for shared policy changes or loss of isolation between environments.
        internal void InvalidateSharedPreflight() {
            Dispatcher.VerifyAccess();
            foreach(var target in targets)SetPreflightConfiguration(target,null);
        }

        // The future verification host supplies a fingerprint covering build, profile,
        // isolation policy and resources. A null revision invalidates previous evidence.
        internal void SetPreflightConfiguration(LocalServer.EnvironmentId target,string revision) {
            Dispatcher.VerifyAccess();
            int j=EnvironmentColumn(target);
            if(String.IsNullOrWhiteSpace(revision)) revision=null;
            else {
                var build=servers[j].Build;
                string input=String.Join("\n",build.BuildId,build.GameVersion,build.SourceRevision,
                    build.IndexSha256,servers[j].Address,revision);
                using(var sha=SHA256.Create())
                    revision=BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(input))).Replace("-","");
            }
            if(configurations[j]==revision) return;
            passedRevision[j]=null;
            configurations[j]=revision;
            revisions[j]++;
            for(int i=0;i<5;i++) {
                var cell=indicators[i,j];
                cell.Generation++;
                if(cell.State!=PreflightState.Unverified || cell.BrowserPending)
                    PaintCheck(i,j,PreflightState.Recheck,"Configuration changed. Previous results no longer apply.");
                else {
                    cell.Details=null;
                    PaintCheck(i,j,PreflightState.Unverified,"No verification evidence for this configuration.");
                }
            }
            if(!verifying[j])RefreshVerification(j);
        }

        // No automatic callers. Only a separately approved verification stage may
        // supply a verifier. Summaries must contain no credentials or airline data.
        private async Task RunPreflightItemAsync(LocalServer.EnvironmentId target,PreflightItem item,
            PreflightVerifier verifier) {
            Dispatcher.VerifyAccess();
            int i=(int)item,j=EnvironmentColumn(target);
            if(i<0 || i>=5) throw new ArgumentOutOfRangeException("item");
            var cell=indicators[i,j];
            if(closed || cell.State==PreflightState.Checking) return;
            string revision=configurations[j];
            if(verifier==null || revision==null) {
                PaintCheck(i,j,PreflightState.Unverified,"Verification requires a configured check and a current build identity.");
                return;
            }
            long generation=++cell.Generation;
            PaintCheck(i,j,PreflightState.Checking,"Awaiting verification evidence.");
            PreflightEvidence result;
            try {
                result=await verifier(target,item,revision);
                VerificationToken(j).ThrowIfCancellationRequested();
                if(!closed && isolationIdentity!=null)await RefreshIsolationAsync(VerificationToken(j));
            } catch(OperationCanceledException) {
                if(!closed && generation==cell.Generation)
                    PaintCheck(i,j,PreflightState.Unverified,"Verification cancelled.");
                return;
            } catch(Exception) {
                if(!closed && generation==cell.Generation)
                    PaintCheck(i,j,PreflightState.Failed,"Verification could not finish. Review the check before retrying.");
                return;
            }
            // Serialize publication with watcher callbacks, including those whose
            // dispatcher notification has not yet reached the dashboard.
            lock(resourceGates[j]) {
                VerificationToken(j).ThrowIfCancellationRequested();
                if(closed || generation!=cell.Generation) return;
                bool protection=item==PreflightItem.SaveIsolation || item==PreflightItem.BrowserIsolation || item==PreflightItem.CloudProtection || item==PreflightItem.LeaderboardProtection;
                if((item==PreflightItem.ResourceMapping || protection) &&
                   (resourceDirty[j] || settledChanges[j]!=resourceChanges[j])) {
                    PaintCheck(i,j,PreflightState.Recheck,"Resources changed during verification. Verify again.");
                } else if(result==null || String.IsNullOrWhiteSpace(result.Summary)) {
                    PaintCheck(i,j,PreflightState.Unverified,"No supporting evidence was returned.");
                } else if(result.Configuration!=revision) {
                    PaintCheck(i,j,PreflightState.Recheck,"Evidence belongs to a different configuration.");
                } else if(protection && result.BrowserPending) {
                    PaintCheck(i,j,PreflightState.Unverified,result.Summary);
                    cell.BrowserPending=true;
                    Record(j,cell.Name+" offline inspection complete. Browser verification pending.");
                } else {
                    PaintCheck(i,j,result.Passed?PreflightState.Passed:PreflightState.Failed,result.Summary);
                }
            }
        }
    }
}

