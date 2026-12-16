using System;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Threading;
using System.Threading;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace OffBlocks {
 public sealed partial class ControlCentreWindow {
    readonly DispatcherTimer syncClock=new DispatcherTimer{Interval=TimeSpan.FromMinutes(15)};
    readonly List<string> notices=new List<string>();
    readonly List<string> revisionsSeen=new List<string>();
    RepoSnapshot snapshot;
    Button syncButton;
    StackPanel syncBody;
    bool updating,checkingRepo,syncUnavailable;
    string syncError="",syncAction="";
    CancellationTokenSource syncCancel;
    static string Short(string id){return id.Substring(0,8);}
    static string Ledger {get{return Path.Combine(ReleaseInfo.Store,"history.txt");}}
    void Notice(string value){
        if(notices.Count>0 && notices[0].EndsWith(value,StringComparison.Ordinal))return;
        notices.Insert(0,DateTime.Now.ToString("g")+"   "+value);
        if(notices.Count>50)notices.RemoveAt(50);
        Record(-1,value);
    }
    void InitializeDevelopment(){
        try{
            ReleaseInfo.Plain(ReleaseInfo.Home);
            ReleaseInfo.Ensure(ReleaseInfo.Store);ReleaseInfo.Ensure(ReleaseInfo.Approvals);
            if(File.Exists(Ledger)){
                ReleaseInfo.Plain(Ledger);
                foreach(var line in File.ReadLines(Ledger).Reverse().Take(25)){
                    var fields=line.Split(' ');
                    if(fields.Length==3 && ReleaseInfo.Valid(fields[1]) && ReleaseInfo.Valid(fields[2])){
                        revisionsSeen.Add(fields[1]);revisionsSeen.Add(fields[2]);
                        notices.Add(fields[0]+"   "+Short(fields[1])+" → "+Short(fields[2]));
                    }
                }
            }
            if(File.Exists(ReleaseInfo.Current)){
                ReleaseInfo.Plain(ReleaseInfo.Current);
                var current=ReleaseInfo.Installed(File.ReadAllText(ReleaseInfo.Current).Trim());
                SelectDevelopment(current,false);
            }
        }catch(Exception){
            syncUnavailable=true;
            Notice("Cannot open saved release state. Using packaged v432. Check release folders and approvals.");
        }
    }
    void SelectDevelopment(ReleaseInfo next,bool refresh){
        string profiles=Path.Combine(ReleaseInfo.Home,"Browser Profiles");
        ReleaseInfo.Plain(profiles);
        if(!next.IsBase)ReleaseInfo.Ensure(Path.Combine(profiles,next.Profile));
        var server=new LocalServer(targets[1],next);
        if(refresh)server.ResourceUnavailable+=delegate(string category){Record(1,"Missing local resource in "+category+".");};
        servers[1].Dispose();servers[1]=server;
        browser.DevelopmentName=next.Profile;
        if(refresh){LoadArtifact();
            Versions[1].Text=next.Version;errors[1]=null;lastObservation=null;
            UpdateResourceIdentity(1);RefreshServers();
        }
    }
    Button SyncButton(){
        syncButton=Control("Sync",Symbol.Layers,true,textSize:17);
        syncButton.Width=210;syncButton.IsEnabled=true;
        syncButton.Click+=delegate{ShowPanel(3);};
        return syncButton;
    }
    void ConnectSync(){
        Loaded+=async delegate{LoadArtifact();syncClock.Start();await Poll();};
        syncClock.Tick+=async delegate{await Poll();};
        Closed+=delegate{syncClock.Stop();if(syncCancel!=null)syncCancel.Cancel();};
    }
    private async void StartPoll(){await Poll();}
    async Task Poll(){
        if(checkingRepo||updating||closed)return;
        checkingRepo=true;DrawSync();
        var local=servers[1].Build.SourceRevision;
        try{
            var token=resourceLifetime.Token;
            var next=await Task.Run(()=>RepoSnapshot.Fetch(local,token),token);
            if(closed)return;
            bool changed=snapshot==null||next.Main!=snapshot.Main||next.Development!=snapshot.Development||
                next.Launcher!=snapshot.Launcher||next.Conflicts!=snapshot.Conflicts||!next.Proposals.SequenceEqual(snapshot.Proposals);
            if(changed||syncError.Length>0)Notice("GitHub "+Short(next.Development)+"   "+next.Summary+"   •   "+next.Proposals.Count+" proposals");
            snapshot=next;syncError="";
        }catch(Exception){
            if(!closed){syncError="GitHub unavailable or rate limited. Updates paused. Local play remains available.";Notice(syncError);}
        }finally{checkingRepo=false;if(!closed)DrawSync();}
    }
    Button ActionButton(string title,bool enabled,Action click){
        var b=Control(title,null,true,textSize:15);b.Margin=new Thickness(0,0,10,6);
        b.Width=title.Length*9+42;b.IsEnabled=enabled;b.ToolTip=title;b.Click+=delegate{click();};return b;
    }
    void DrawSync(){
        string status=updating?"Updating…":checkingRepo?"Checking…":syncError!=""?"Offline":
            NeedsReview()?"Review":snapshot==null?"Open":snapshot.Eligible?"Review":snapshot.Proposals.Count>0?"Proposals":
            snapshot.Summary!="Game content current"?"Review":"Current";
        var label=(TextBlock)((StackPanel)syncButton.Content).Children[1];
        label.Text="Sync   ·   "+status;
        label.Foreground=Ink(status=="Current"?Teal:"#FFC456");
        syncButton.ToolTip="Synchronization manager • "+status;
        if(syncBody==null)return;
        var body=syncBody;body.Children.Clear();
        var row=new WrapPanel();
        row.Children.Add(ActionButton("Sync now",!checkingRepo&&!updating,async ()=>await Poll()));
        bool idle=!readingArtifact&&!updating&&!checkingRepo&&!syncUnavailable&&!verifying.Any(x=>x)&&!pending.Any(x=>x)&&!playing.Any(x=>x);
        var current=servers[1].Build.SourceRevision;
        var target=snapshot==null?null:snapshot.Development;
        bool fresh=snapshot!=null && syncError=="" && snapshot.CheckedFrom==current && (DateTime.UtcNow-snapshot.Time).TotalMinutes<=15;
        bool available=fresh && snapshot.Eligible;
        bool reviewed=available && File.Exists(ReleaseInfo.Approval(target));
        row.Children.Add(ActionButton("Update Development",idle&&reviewed,async ()=>await ChangeRelease(target,false)));
        if(updating)row.Children.Add(ActionButton("Cancel",true,()=>{if(syncCancel!=null)syncCancel.Cancel();CancelVerification(1,"Update cancelled.");}));
        body.Children.Add(row);
        body.Children.Add(LineOfText("Checks every 15 minutes while open   •   "+(snapshot==null?"No successful check yet":"Last checked "+snapshot.Time.ToLocalTime().ToString("g")),Muted,14));
        if(syncError!="")body.Children.Add(LineOfText(syncError,"#FFC456",15));
        if(syncAction!="")body.Children.Add(LineOfText(syncAction,Teal,15));
        if(servers[1].Build.Release.Maintenance){
            var evidence=PanelCard(body,"Gameplay and saves   •   Passed 16 Dec 2026",Teal);
            evidence.Children.Add(LineOfText("Development 8357f6f   •   Claude 1797445839-8a93   •   Matching HTML",White,15));
            evidence.Children.Add(LineOfText("4,007 airport codes, hub selection, cash display, six tabs and MBJ–MIA flights passed.",White,15));
            evidence.Children.Add(LineOfText("Edge restart, v432 import, backup restore and save isolation passed. See Regression.md in the game folder.",White,15));
            evidence.Children.Add(LineOfText("Recorded local results only. Verify this installation before play. Cloud saves and live weather were outside scope.",Muted,14));
        }
        ArtifactCard(body,fresh);ShowAssets(body);
        var card=PanelCard(body,"Game versions",Teal);
        card.Children.Add(LineOfText("Original   ·   v432   ·   "+Short(ReleaseInfo.Frozen)+"   ·   Protected",White,16));
        card.Children.Add(LineOfText("Development   ·   "+servers[1].Build.GameVersion+"   ·   "+Short(current)+"   ·   Local saves",White,16));
        if(snapshot!=null){
            Field(card,"GitHub main",snapshot.Main);
            Field(card,"GitHub development",target);
            card.Children.Add(LineOfText("Published 0.8 branch   ·   "+snapshot.Launcher+"   •   Local 0.8.1",Muted,14));
            card.Children.Add(LineOfText(snapshot.Summary,available?"#FFC456":Teal,16));
            if(available)card.Children.Add(LineOfText(!reviewed?"Requires local review record in Approvals for this exact commit.":idle?"Review the paths below before installing.":"Stop both games and checks before updating.",Muted,14));
            var review=PanelCard(body,"Review changes",White);
            Field(review,"Incoming paths",snapshot.Changes);
            review.Children.Add(LineOfText("Open pull requests and potential conflicts",Teal,16));
            foreach(string p in snapshot.Proposals)review.Children.Add(LineOfText(p,White,15));
            review.Children.Add(LineOfText(snapshot.Conflicts,"#FFC456",15));
            Field(review,"Task owners and status from development",snapshot.Tasks);
        }
        var archive=PanelCard(body,"Development backups",White);
        archive.Children.Add(LineOfText("Previous builds stay in place with separate profiles. Restore reruns verification.",Muted,14));
        foreach(string id in revisionsSeen.Concat(new[]{ReleaseInfo.Frozen}).Distinct().Where(x=>x!=servers[1].Build.Release.Commit)){
            string key=id;
            archive.Children.Add(ActionButton("Restore "+Short(key),idle,async ()=>await ChangeRelease(key,true)));
        }
        var events=PanelCard(body,"Notifications and history",Teal);
        foreach(var entry in notices)events.Children.Add(LineOfText(entry,White,14));
        events.Children.Add(LineOfText("Claude artifacts are separate. Only submitted GitHub changes appear here. No merges or deployments.",Muted,14));
    }

    async Task ChangeRelease(string id,bool restore){
        if(readingArtifact||updating||checkingRepo||syncUnavailable||verifying.Any(x=>x)||playing.Any(x=>x)||pending.Any(x=>x))return;
        ReleaseInfo next;
        try{next=restore?ReleaseInfo.Installed(id):ReleaseInfo.Review(id);}
        catch{Notice("Review record or backup unavailable. No files changed.");DrawSync();return;}
        if(!restore && (snapshot==null||snapshot.Development!=id||!snapshot.Eligible||syncError!=""||(DateTime.UtcNow-snapshot.Time).TotalMinutes>15))return;
        var prior=servers[1].Build.Release;
        if(!restore && NeedsReview() && MessageBox.Show(this,"Claude handoff needs review.\n\n"+AssetSummary()+"\n\nReview the HTML, asset list and overlapping proposals first. Continue to the separate GitHub installation confirmation? No artifact data will be applied.","Handoff review",MessageBoxButton.YesNo,MessageBoxImage.Warning,MessageBoxResult.No)!=MessageBoxResult.Yes)return;
        if(MessageBox.Show(this,(restore?"Restore ":"Install ")+next.Version+" in Development?\n\n"+id+
            "\nReviewed index SHA-256\n"+next.Index+"\n\nThe previous build and profile will be retained. Verification will start in Edge. Original stays unchanged.",
            "Confirm Development change",MessageBoxButton.YesNo,MessageBoxImage.Question,MessageBoxResult.No)!=MessageBoxResult.Yes)return;
        if(closed||updating||checkingRepo||verifying.Any(x=>x)||playing.Any(x=>x)||pending.Any(x=>x))return;
        updating=true;
        syncCancel=CancellationTokenSource.CreateLinkedTokenSource(resourceLifetime.Token,CancellationToken.None);
        var token=syncCancel.Token;
        bool selected=false,committed=false;
        try{
            syncAction="Checking "+Short(id)+" and keeping "+Short(prior.Commit)+" available…";DrawSync();
            RefreshServers();RefreshVerification(0);RefreshVerification(1);
            await Task.Run(()=>{
                if(!restore){
                    var fresh=RepoSnapshot.Fetch(prior.Commit,token);
                    if(fresh.Development!=id || !fresh.Eligible)throw new InvalidDataException();
                    next.Stage(RepoSnapshot.Archive(id,token),token);
                }
                var checkedBuild=ReleaseInfo.Installed(id);
                if(!next.Same(checkedBuild))throw new InvalidDataException();
                next=checkedBuild;
                using(var candidate=new LocalServer(targets[1],next)){
                    if(candidate.ResourceProblem(targets[1],token)!=null)throw new InvalidDataException();
                }
            },token);
            token.ThrowIfCancellationRequested();
            selected=true;SelectDevelopment(next,true);
            syncAction="Verifying the candidate with a disposable Edge profile…";DrawSync();
            await VerifyEnvironmentAsync(1);
            token.ThrowIfCancellationRequested();
            if(passedRevision[1]==null || passedRevision[1]!=configurations[1] || resourceDirty[1] || !next.Same(ReleaseInfo.Review(id)))throw new InvalidDataException();
            ReleaseInfo.Plain(ReleaseInfo.Store);
            if(File.Exists(Ledger))ReleaseInfo.Plain(Ledger);
            File.AppendAllText(Ledger,DateTime.UtcNow.ToString("s")+"Z "+prior.Commit+" "+id+Environment.NewLine);
            ReleaseInfo.Activate(id);committed=true;
            revisionsSeen.Insert(0,prior.Commit);
            syncAction="Development verified and activated at "+Short(id)+".";
        }catch(Exception){
            if(!closed&&selected&&!committed)SelectDevelopment(prior,true);
            syncAction="Change cancelled or verification failed. Previous Development retained. Check Logs and review fingerprints.";
        }finally{
            updating=false;syncCancel.Dispose();syncCancel=null;
            if(!closed){
                Notice(syncAction);RefreshVerification(0);RefreshVerification(1);RefreshServers();DrawSync();
                if(committed)StartPoll();
            }
        }
    }
 }
}




