using System;
using System.Collections.Generic;
using System.IO;
using System.Net.Sockets;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Input;
using System.Windows.Threading;

namespace OffBlocks {
    public sealed partial class ControlCentreWindow {
        private readonly Queue<string> history=new Queue<string>();
        private readonly string[] panelNames={"Versions","Backups","Logs","Synchronization"};
        private static string Area(int i) { return i<0?"Sync":i==0?"Baseline":"Development"; }

        // Callers supply controlled messages, never exception text, URLs or save data.
        private void Record(int slot,string message) {
            lock(history) {
                if(history.Count>=300) history.Dequeue();
                history.Enqueue(DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")+"   "+Area(slot)+"   "+message);
            }
        }
        private void RecordStartupFailure(int slot,Exception ex,bool started) {
            var socket=ex.GetBaseException() as SocketException;
            if(socket!=null && socket.SocketErrorCode==SocketError.AddressAlreadyInUse)
                Record(slot,"Port "+(slot==0?"8080":"8081")+" occupied. Startup cancelled.");
            else Record(slot,started?"Browser launch failed.":"Server startup failed.");
        }
        private void ConnectPanels() {
            for(int i=0;i<3;i++) {
                int panel=i;
                Toolbar[i].ToolTip="View "+panelNames[i].ToLowerInvariant();
                Toolbar[i].Click+=delegate { ShowPanel(panel); };
                Toolbar[i].IsEnabled=true;
            }
            for(int i=0;i<2;i++) {
                int slot=i;
                servers[i].ResourceUnavailable+=delegate(string category) {
                    Record(slot,"Missing local resource in "+category+".");
                };
            }
        }
        private static TextBlock LineOfText(string value,string color,int size) {
            var text=Label(value,size,color);
            text.TextWrapping=TextWrapping.Wrap;
            text.Margin=new Thickness(0,3,0,5);
            return text;
        }
        private static StackPanel PanelCard(StackPanel parent,string heading,string accent) {
            var frame=Box("#101C27",Line);
            frame.Margin=new Thickness(0,12,8,4);
            frame.Padding=new Thickness(18,12,18,14);
            var content=new StackPanel();
            frame.Child=content;
            var title=LineOfText(heading,accent,20);
            title.FontWeight=FontWeights.SemiBold;
            content.Children.Add(title);
            parent.Children.Add(frame);
            return content;
        }
        private static void Field(StackPanel card,string name,string value) {
            var caption=LineOfText(name,Muted,14);
            caption.FontWeight=FontWeights.SemiBold;
            caption.Margin=new Thickness(0,6,0,3);
            card.Children.Add(caption);
            var data=new TextBox {Text=value,IsReadOnly=true,IsReadOnlyCaretVisible=true,
                Background=Ink("#0A151F"),Foreground=Ink(White),BorderThickness=new Thickness(0),
                FontFamily=new FontFamily("Consolas"),FontSize=15,TextWrapping=TextWrapping.Wrap,
                HorizontalScrollBarVisibility=ScrollBarVisibility.Disabled,
                VerticalScrollBarVisibility=ScrollBarVisibility.Disabled,Padding=new Thickness(6,4,6,4)};
            System.Windows.Automation.AutomationProperties.SetName(data,name);
            card.Children.Add(data);
        }
        private void VersionPanel(StackPanel body) {
            var a=servers[0].Build;var b=servers[1].Build;
            var differences=new List<string>();
            if(a.GameVersion!=b.GameVersion) differences.Add("game version");
            if(a.SourceRevision!=b.SourceRevision) differences.Add("source commit");
            if(a.IndexSha256!=b.IndexSha256) differences.Add("reviewed page fingerprint");
            body.Children.Add(LineOfText(differences.Count==0?"Both environments reference the same game source.":
                "Different references for "+String.Join(", ",differences)+".",White,16));
            body.Children.Add(LineOfText("Configured references only. Build IDs include the environment and server compilation. No live GitHub lookup or file verification.",Muted,14));
            for(int i=0;i<2;i++) {
                var build=servers[i].Build;
                var card=PanelCard(body,Area(i)+"   /   "+build.GameVersion,i==0?"#8BCBFA":"#FFC361");
                Field(card,"Local build ID",build.BuildId);
                Field(card,"Recorded GitHub game commit",build.SourceRevision);
                Field(card,"Reviewed index.html SHA-256",build.IndexSha256);
            }
        }
        private void BackupPanel(StackPanel body) {
            body.Children.Add(LineOfText("Read-only archive list. Dates use local time. Recorded checksums have not been rechecked.",Muted,14));
            string root=Path.GetFullPath(Path.Combine(Path.GetDirectoryName(typeof(ControlCentreWindow).Assembly.Location),"..",".."));
            int count=0;
            foreach(string dir in new[]{"Repository-v432","Backups"}) {
                try {
                    var folder=new DirectoryInfo(Path.Combine(root,dir));
                    if(!folder.Exists || (folder.Attributes & FileAttributes.ReparsePoint)!=0) {
                        body.Children.Add(LineOfText(dir+" folder unavailable.","#FFC361",14));continue;
                    }
                    foreach(var f in folder.GetFiles("*.zip",SearchOption.TopDirectoryOnly)) {
                        if((f.Attributes & FileAttributes.ReparsePoint)!=0) continue;
                        var card=PanelCard(body,f.Name,Teal);
                        count++;
                        string id=dir+"/"+f.Name,hash=null;
                        if(id=="Repository-v432/Off-Blocks-v432-2f04fbc.zip") {
                            card.Children.Add(LineOfText("Full repository snapshot • 1,555 files",White,15));
                            hash="ADD49D7938765C873CFE0EC5F4F524761EBE0533E2996AFD4DDD6A98C3D0AB89";
                        } else if(id=="Backups/Off-Blocks-v432.zip") {
                            card.Children.Add(LineOfText("Earlier resource snapshot • 507 files",White,15));
                            hash="4D4386BBEE248C71B8A53334AAF3B41186B7373C80968E80679FED682E56FDA0";
                        }
                        card.Children.Add(LineOfText(f.Length.ToString("N0")+" bytes   •   Created "+f.CreationTime.ToString("yyyy-MM-dd HH:mm:ss"),White,14));
                        Field(card,"Archive location",f.FullName);
                        Field(card,"Originally recorded SHA-256",hash??"No recorded checksum");
                    }
                } catch(IOException) {body.Children.Add(LineOfText(dir+" metadata unavailable.",Muted,14));}
                  catch(UnauthorizedAccessException) {body.Children.Add(LineOfText(dir+" access denied.",Muted,14));}
            }
            if(count==0)body.Children.Add(LineOfText("No accessible backup archives.",White,16));
        }
        private void ShowPanel(int panel) {
            var area=SystemParameters.WorkArea;
            double width=Math.Min(900,area.Width-32);
            double height=Math.Min(panel==2?650:720,area.Height-32);
            var win=new Window{Owner=this,Title="Off Blocks | "+panelNames[panel],Width=width,Height=height,
                MinWidth=Math.Min(440,width),MinHeight=Math.Min(300,height),WindowStartupLocation=WindowStartupLocation.CenterOwner,
                Background=Ink("#081117"),FontFamily=FontFamily};
            var shell=new DockPanel{Margin=new Thickness(22)};
            var header=Columns(1,0);header.Margin=new Thickness(0,0,0,14);
            Add(header,Heading(panelNames[panel],26));
            var close=Control("Close",Symbol.Close,true);close.IsEnabled=true;close.Width=94;close.ToolTip="Close panel";
            close.Click+=delegate{win.Close();};Add(header,close,1);
            DockPanel.SetDock(header,Dock.Top);shell.Children.Add(header);
            var body=new StackPanel();
            shell.Children.Add(new ScrollViewer{Content=body,HorizontalContentAlignment=HorizontalAlignment.Stretch,
                VerticalScrollBarVisibility=ScrollBarVisibility.Auto,
                HorizontalScrollBarVisibility=ScrollBarVisibility.Disabled});
            win.Content=shell;
            win.PreviewKeyDown+=(s,e)=>{if(e.Key==Key.Escape)win.Close();};
            if(panel==3){syncBody=body;DrawSync();win.Closed+=delegate{syncBody=null;};}
            else if(panel==0)VersionPanel(body);
            else if(panel==1)BackupPanel(body);
            else {
                body.Children.Add(LineOfText("Current session • UTC • newest first • up to 300 events",Muted,14));
                var log=new StackPanel();body.Children.Add(log);
                string[] previous=null;
                Action update=delegate {
                    string[] rows;
                    lock(history)rows=history.ToArray();
                    Array.Reverse(rows);
                    if(previous!=null && System.Linq.Enumerable.SequenceEqual(previous,rows))return;
                    previous=rows;
                    log.Children.Clear();
                    if(rows.Length==0)log.Children.Add(LineOfText("No events recorded this session.",White,16));
                    foreach(string row in rows) {
                        var entry=LineOfText(row,White,15);
                        entry.FontFamily=new FontFamily("Consolas");
                        log.Children.Add(new Border{Child=entry,Padding=new Thickness(8,6,8,6),
                            Margin=new Thickness(0,0,8,0),BorderBrush=Ink(Line),BorderThickness=new Thickness(0,0,0,1)});
                    }
                };
                var timer=new DispatcherTimer{Interval=TimeSpan.FromSeconds(1)};
                timer.Tick+=delegate{update();};win.Closed+=delegate{timer.Stop();};
                update();timer.Start();
            }
            win.ShowDialog();
        }
    }
}
