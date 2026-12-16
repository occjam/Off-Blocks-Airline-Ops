using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
namespace OffBlocks {
 public sealed partial class ControlCentreWindow {
    AssetAudit assetAudit;
    string AssetSummary(){
        if(assetAudit==null||assetAudit.Revision!=servers[1].Build.SourceRevision)return "Assets unverified. Attach the matching CSV report.";
        return assetAudit.Summary;
    }
    void ShowAssets(StackPanel body){
        var card=PanelCard(body,"Images and datasets   ·   Development",Teal);
        card.Children.Add(LineOfText(AssetSummary(),assetAudit!=null&&!assetAudit.Review?Teal:"#FFC456",16));
        card.Children.Add(LineOfText("Compared with the approved file inventory. Unlisted files need review. Only fingerprints confirm a match.",Muted,14));
        var row=new WrapPanel();
        row.Children.Add(ActionButton("Attach CSV",handoff!=null&&!readingArtifact&&!updating,()=>ImportAssets()));
        if(assetAudit!=null && assetAudit.Review){var review=ActionButton("Review files",true,()=>ReviewFiles(assetAudit));review.Name="ReviewAssetFiles";row.Children.Add(review);}
        card.Children.Add(row);
    }
    void ReviewFiles(AssetAudit report){
        var panel=new DockPanel{Margin=new Thickness(16)};
        var filter=new TextBox{FontSize=16,Padding=new Thickness(7),ToolTip="Search by status or path"};
        var list=new ListBox{FontSize=15,Background=Ink("#09151E"),Foreground=Ink(White),BorderThickness=new Thickness(0)};
        var hint=LineOfText("Filter by status or file path",Teal,16);
        foreach(UIElement e in new UIElement[]{hint,filter}){DockPanel.SetDock(e,Dock.Top);panel.Children.Add(e);}
        panel.Children.Add(list);
        list.ItemsSource=report.Issues;
        filter.TextChanged+=delegate{list.ItemsSource=report.Issues.Where(x=>x.IndexOf(filter.Text,StringComparison.OrdinalIgnoreCase)>=0).ToList();};
        var window=new Window{Title="Asset review   ·   "+Short(report.Revision),Owner=Window.GetWindow(syncBody),Width=660,Height=520,
            WindowStartupLocation=WindowStartupLocation.CenterOwner,Background=Ink("#09151E"),Content=panel};
        window.ShowDialog();
    }
    async void ImportAssets(){
        if(handoff==null||readingArtifact||updating)return;
        readingArtifact=true;
        try{
            var picker=new OpenFileDialog{Title="Select the matching Claude inventory",Filter="Claude manifest|*.csv",DereferenceLinks=false};
            if(picker.ShowDialog(Window.GetWindow(syncBody))!=true)return;
            var file=picker.FileName;
            var release=servers[1].Build.Release;
            var item=new Artifact{Label=handoff.Label,Time=handoff.Time,Hash=handoff.Hash,Blob=handoff.Blob};
            var report=await Task.Run(()=>{item.Assets=AssetAudit.Read(file);return AssetAudit.Check(item,release);});
            if(closed||syncBody==null)return;
            if(MessageBox.Show(Window.GetWindow(syncBody),item.Label+"\n\n"+report.Summary+"\n\nSave this asset report locally? No game files will change.",
                "Record asset comparison",MessageBoxButton.YesNo,MessageBoxImage.Question,MessageBoxResult.No)!=MessageBoxResult.Yes)return;
            item.Save();LoadArtifact();Notice("Asset report recorded for "+item.Label);
        }catch(InvalidDataException e){artifactError=e.Message;}
        catch{artifactError="Unable to read the CSV. Check its format and location.";}
        finally{readingArtifact=false;if(!closed)DrawSync();}
    }
 }
}

