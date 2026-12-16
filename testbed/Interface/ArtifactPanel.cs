using System;
using System.IO;
using System.Windows;
using System.Windows.Controls;
using System.Threading.Tasks;
using Microsoft.Win32;
namespace OffBlocks {
 public sealed partial class ControlCentreWindow {
    Artifact handoff;
    bool readingArtifact;
    string artifactError="";
    string draftLabel="";
    void LoadArtifact(){
        assetAudit=null;try{handoff=Artifact.Load();if(handoff!=null)assetAudit=AssetAudit.Check(handoff,servers[1].Build.Release);artifactError="";}
        catch{artifactError="Saved handoff unreadable. Import the export again.";}
    }
    bool NeedsReview(){
        return artifactError!="" || (handoff!=null && (assetAudit==null||assetAudit.Review||assetAudit.Revision!=servers[1].Build.SourceRevision||snapshot==null||handoff.Blob!=snapshot.IndexBlob||handoff.Hash!=servers[1].Build.IndexSha256));
    }
    void ArtifactCard(StackPanel body,bool fresh){
        var card=PanelCard(body,"Claude artifact   ·   index.html",Teal);
        if(handoff!=null){
            Field(card,"Last handoff",handoff.Label+"   ·   "+handoff.Time+" UTC");
            card.Children.Add(LineOfText(handoff.Status(servers[1].Build.IndexSha256,fresh?snapshot:null),NeedsReview()||!fresh?"#FFC456":Teal,15));
            Field(card,"Export SHA-256",handoff.Hash);
        }else card.Children.Add(LineOfText("Awaiting an HTML export. Private Claude chats are not monitored.",Muted,15));
        if(artifactError!="")card.Children.Add(LineOfText(artifactError,"#FFC456",15));
        card.Children.Add(LineOfText("Enter the artifact version or label. A companion -manifest.csv is checked automatically.",Muted,14));
        var row=new WrapPanel{Margin=new Thickness(0,8,0,0)};
        var input=new TextBox{Text=draftLabel,Background=Ink("#09151E"),Foreground=Ink(White),CaretBrush=Ink(Teal),BorderBrush=Ink("#395568"),VerticalContentAlignment=VerticalAlignment.Center,Width=236,MaxLength=64,FontSize=15,Padding=new Thickness(6),Margin=new Thickness(0,0,10,6),ToolTip="Artifact version or label"};
        input.TextChanged+=delegate{draftLabel=input.Text;};
        row.Children.Add(input);
        row.Children.Add(ActionButton(readingArtifact?"Reading…":"Compare HTML",!readingArtifact&&!updating,()=>ImportArtifact(input.Text.Trim())));
        card.Children.Add(row);
    }
    async void ImportArtifact(string label){
        if(readingArtifact||updating)return;
        readingArtifact=true;
        try{
            if(label.Length==0)throw new InvalidDataException("Enter a label first.");
            var dialog=new OpenFileDialog{Filter="HTML export|*.html;*.htm",Title="Select the exported Off Blocks HTML",DereferenceLinks=false};
            if(dialog.ShowDialog(syncBody==null?this:Window.GetWindow(syncBody))!=true)return;
            var file=dialog.FileName;
            DrawSync();
            var release=servers[1].Build.Release;
            var item=await Task.Run(()=>Artifact.Inspect(file,label));
            var companion=Path.Combine(Path.GetDirectoryName(file),Path.GetFileNameWithoutExtension(file)+"-manifest.csv");
            var report=await Task.Run(()=>{
                if(File.Exists(companion))item.Assets=AssetAudit.Read(companion);
                return AssetAudit.Check(item,release);
            });
            if(closed)return;
            var comparison=item.Status(servers[1].Build.IndexSha256,syncError=="" && snapshot!=null && snapshot.CheckedFrom==servers[1].Build.SourceRevision && (DateTime.UtcNow-snapshot.Time).TotalMinutes<=15?snapshot:null);
            if(MessageBox.Show(syncBody==null?this:Window.GetWindow(syncBody),item.Label+"\n\n"+comparison+"\n\n"+(report==null?"No companion CSV. Assets will be unverified.":report.Summary)+
                "\n\nReplace the last local handoff record with this label, time, fingerprints and asset records? The HTML will not be installed or uploaded.",
                "Record handoff?",MessageBoxButton.YesNo,MessageBoxImage.Question,MessageBoxResult.No)!=MessageBoxResult.Yes)return;
            item.Save();LoadArtifact();draftLabel="";Notice("Recorded Claude handoff "+label);
        }catch(InvalidDataException e){artifactError=e.Message;}
        catch{artifactError="Could not read the local export or save its record. Check permissions and try again.";}
        finally{readingArtifact=false;if(!closed)DrawSync();}
    }
 }
}


