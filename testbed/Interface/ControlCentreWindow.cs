using System;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;

namespace OffBlocks {
    // Window layout. Connection and lifecycle logic is in ServerControls.cs.
    public sealed partial class ControlCentreWindow : Window {
        const string White="#F3F7FA", Muted="#C8D5E0", Teal="#31E6D1", Line="#294050";
        readonly BitmapSource art;
        private TextBlock launchHint;
        public readonly Button[] LaunchButtons=new Button[2], StopButtons=new Button[2];
        public readonly TextBlock[,] CheckStatus=new TextBlock[5,2];
        public readonly TextBlock[] ServerStatus=new TextBlock[2], Versions=new TextBlock[2];
        public readonly Button[] Toolbar=new Button[4];
        static Brush Ink(string value) {
            var b=new SolidColorBrush((Color)ColorConverter.ConvertFromString(value)); b.Freeze();return b;
        }
        static TextBlock Label(string text,double size,string color=White,bool bold=false) {
            return new TextBlock { Text=text, FontSize=size, Foreground=Ink(color),
                FontWeight=bold?FontWeights.SemiBold:FontWeights.Normal,VerticalAlignment=VerticalAlignment.Center };
        }
        static TextBlock Heading(string text,double size) {
            var heading=Label(text,size);
            heading.FontWeight=FontWeights.Bold;
            return heading;
        }
        static StackPanel Row() { return new StackPanel {Orientation=Orientation.Horizontal,VerticalAlignment=VerticalAlignment.Center}; }
        enum Symbol { Shield, Cloud, Trophy, Layers, Save, Database, Document, Stop, Lock, Close }
        static FrameworkElement CreateVectorIcon(Symbol symbol,string color=Teal,double size=19) {
            var margin=new Thickness(0,0,10,0);
            // Keep the existing panel close glyph outside the dashboard icon set.
            if(symbol==Symbol.Close) {
                var close=Label("\uE8BB",size,color);
                close.FontFamily=new FontFamily("Segoe MDL2 Assets");
                close.Margin=margin;return close;
            }
            // A shared 24-unit canvas keeps strokes and optical margins consistent.
            string data;
            switch(symbol) {
                case Symbol.Shield:
                    data="M12,2 Q16,5 21,5 V11 Q21,18 12,22 Q3,18 3,11 V5 Q8,5 12,2 Z";break;
                case Symbol.Cloud:
                    data="M6,19 C0,19 0,10 5.5,10 C6,2 17,2 18,10 C24,10 24,19 18,19 Z";break;
                case Symbol.Trophy:
                    data="M6,3 H18 V8 C18,17 6,17 6,8 Z M6,5 H2 Q2,12 7,12 M18,5 H22 Q22,12 17,12 M12,15 V18 L8,21 H16 L12,18";break;
                case Symbol.Layers:
                    data="M2,7 L12,2 22,7 12,12 Z M2,12 L12,17 22,12 M2,17 L12,22 22,17";break;
                case Symbol.Save:
                    data="M3,3 H17 L21,7 V21 H3 Z M7,3 V9 H16 V3 M7,21 V14 H17 V21 M13,5 V7";break;
                case Symbol.Database:
                    data="M3,6 C3,1 21,1 21,6 C21,11 3,11 3,6 Z M3,6 V18 C3,23 21,23 21,18 V6 M3,12 C3,17 21,17 21,12";break;
                case Symbol.Document:
                    data="M5,2 H14 L20,8 V22 H5 Z M14,2 V8 H20 M9,12 H16 M9,16 H16";break;
                case Symbol.Stop:
                    data="M4,4 H20 V20 H4 Z";break;
                case Symbol.Lock:
                    data="M4,10 H20 V21 H4 Z M7,10 V7 A5,5 0 0 1 17,7 V10 M12,14 V17";break;
                default: throw new ArgumentOutOfRangeException("symbol");
            }
            var ink=Ink(color);
            var canvas=new Canvas{Width=24,Height=24};
            canvas.Children.Add(new System.Windows.Shapes.Path {
                Data=Geometry.Parse(data),Stroke=ink,StrokeThickness=1.7,
                StrokeLineJoin=PenLineJoin.Round,StrokeStartLineCap=PenLineCap.Round,
                StrokeEndLineCap=PenLineCap.Round,Fill=symbol==Symbol.Stop?ink:null
            });
            return new Viewbox{Child=canvas,Width=size,Height=size,Margin=margin,
                VerticalAlignment=VerticalAlignment.Center,IsHitTestVisible=false};
        }
        static Border Box(string background,string border,double radius=10) {
            return new Border { Background=Ink(background),BorderBrush=Ink(border),BorderThickness=new Thickness(1),
                CornerRadius=new CornerRadius(radius) };
        }
        static Grid Columns(params double[] weights) {
            var g=new Grid();
            foreach(double w in weights)g.ColumnDefinitions.Add(new ColumnDefinition{
                Width=w==0?GridLength.Auto:new GridLength(w,GridUnitType.Star)});
            return g;
        }
        static void Add(Grid g,FrameworkElement item,int column=0,int row=0) {
            Grid.SetColumn(item,column);Grid.SetRow(item,row);g.Children.Add(item);
        }
        static FrameworkElement Status(TextBlock label,bool filled) {
            var r=Row();r.Children.Add(new Ellipse{Width=11,Height=11,Stroke=Ink(Muted),StrokeThickness=1.4,
                Fill=filled?Ink("#8898A6"):Brushes.Transparent, Margin=new Thickness(0,0,9,0)});
            r.Children.Add(label);return r;
        }
        static Button Control(string name,Symbol? glyph,bool flat=false,bool compact=false,double textSize=16) {
            var row=Row();row.HorizontalAlignment=HorizontalAlignment.Center;
            if(glyph.HasValue) {
                var icon=CreateVectorIcon(glyph.Value,flat?Teal:"#BDC6CE",compact?14:18);
                if(compact)icon.Margin=new Thickness(0);
                row.Children.Add(icon);
            }
            if(!compact)row.Children.Add(Label(name,textSize,flat?Muted:"#CBD5DF",true));
            var template=new ControlTemplate(typeof(Button));
            var frame=new FrameworkElementFactory(typeof(Border));
            frame.SetValue(Border.CornerRadiusProperty,new CornerRadius(6));
            frame.SetValue(Border.BackgroundProperty,flat?Brushes.Transparent:Ink("#273440"));
            frame.SetValue(Border.BorderBrushProperty,flat?Brushes.Transparent:Ink("#465663"));
            frame.SetValue(Border.BorderThicknessProperty,new Thickness(1));
            var presenter=new FrameworkElementFactory(typeof(ContentPresenter));
            presenter.SetValue(FrameworkElement.VerticalAlignmentProperty,VerticalAlignment.Center);
            presenter.SetValue(FrameworkElement.HorizontalAlignmentProperty,HorizontalAlignment.Center);
            frame.AppendChild(presenter);template.VisualTree=frame;
            template.Triggers.Add(new Trigger { Property=Button.IsEnabledProperty,Value=false,
                Setters={new Setter(Button.OpacityProperty,0.55)} });
            var button=new Button{Content=row,IsEnabled=false,Template=template,Height=43,MinWidth=compact?46:0,
                ToolTip="Unavailable during interface setup"};
            ToolTipService.SetShowOnDisabled(button,true);
            AutomationProperties.SetName(button,name);return button;
        }
        Image Artwork(Int32Rect rect,double height) {
            // Reuse only the artwork from the approved 1536 x 1024 design.
            double x=art.PixelWidth/1536.0,y=art.PixelHeight/1024.0;
            var crop=new CroppedBitmap(art,new Int32Rect((int)(rect.X*x),(int)(rect.Y*y),
                (int)(rect.Width*x),(int)(rect.Height*y)));
            return new Image{Source=crop,Height=height,Stretch=Stretch.Uniform};
        }
        Border Card(int n,out Image plane) {
            bool original=n==0;
            var b=Box("#0E1922",original?"#355A73":"#675239");
            b.Padding=new Thickness(14,8,14,13);
            var p=new StackPanel();b.Child=p;
            var header=Columns(0,1,0);header.MinHeight=38;
            Add(header,Heading(original?"Baseline":"Development",26));
            Versions[n]=Label("v432",16,original?"#8BCBFA":"#FFC361",true);
            Versions[n].Margin=new Thickness(12,2,0,0);Add(header,Versions[n],1);
            ServerStatus[n]=Label("Stopped",16,Muted);Add(header,Status(ServerStatus[n],true),2);
            p.Children.Add(header);
            // Let the card width determine the image height, preserving its aspect ratio.
            plane=Artwork(new Int32Rect(original?43:797,210,693,209),Double.NaN);
            plane.MaxHeight=240;
            plane.Margin=new Thickness(0,6,0,0);p.Children.Add(plane);
            var address=Label(original?"127.0.0.1:8080":"127.0.0.1:8081",16);
            address.FontFamily=new FontFamily("Consolas");address.Margin=new Thickness(4,7,0,10);p.Children.Add(address);
            var controls=Columns(1,0);
            LaunchButtons[n]=Control(original?"Launch Original":"Launch Development",Symbol.Shield,textSize:19);
            StopButtons[n]=Control(original?"Stop original":"Stop development",Symbol.Stop,false,true);
            StopButtons[n].Margin=new Thickness(10,0,0,0);
            Add(controls,LaunchButtons[n]);Add(controls,StopButtons[n],1);p.Children.Add(controls);
            return b;
        }
        Border Checklist() {
            var b=Box("#0E1922",Line);var p=new StackPanel();b.Child=p;
            string[] names={"Browser isolation","Cloud protection","Leaderboard protection","Resource mapping","Save isolation"};
            Symbol[] icons={Symbol.Shield,Symbol.Cloud,Symbol.Trophy,Symbol.Layers,Symbol.Save};
            for(int i=-1;i<5;i++){
                var g=Columns(50,25,25);g.Height=i<0?47:38;g.Margin=new Thickness(20,0,12,0);
                if(i<0){
                    Add(g,Heading("Preflight checks",24));
                    Add(g,VerificationHeader(0),1);Add(g,VerificationHeader(1),2);
                } else {
                    var r=Row();r.Children.Add(CreateVectorIcon(icons[i],Muted));r.Children.Add(Label(names[i],18));Add(g,r);
                    for(int j=0;j<2;j++){
                        var t=Label("Not verified",17,Muted);CheckStatus[i,j]=t;
                        AutomationProperties.SetName(t,(j==0?"Baseline ":"Development ")+names[i]+" not verified");
                        Add(g,CheckCell(i,j,names[i],t),j+1);
                    }
                }
                p.Children.Add(new Border{Child=g,BorderBrush=Ink(Line),BorderThickness=new Thickness(0,0,0,i==4?0:1)});
            }
            return b;
        }
        public ControlCentreWindow() {
            // Preflight indicators read build metadata while the dashboard is constructed.
            // Creating the managers does not start their listeners.
            for(int i=0;i<targets.Length;i++) servers[i]=new LocalServer(targets[i]);
            InitializeDevelopment();
            Title="Off Blocks | Control Centre";Width=1100;Height=810;MinWidth=850;MinHeight=650;
            WindowStartupLocation=WindowStartupLocation.CenterScreen;
            FontFamily=new FontFamily("Segoe UI");Background=Ink("#081117");
            TextOptions.SetTextFormattingMode(this,TextFormattingMode.Display);
            using(var s=typeof(ControlCentreWindow).Assembly.GetManifestResourceStream("OffBlocks.Design.png")){
                art=BitmapFrame.Create(s,BitmapCreateOptions.PreservePixelFormat,BitmapCacheOption.OnLoad);art.Freeze();
            }
            // Keep the toolbar visible even when the dashboard needs vertical scrolling.
            var dashboard=new Grid{MaxWidth=1680,Margin=new Thickness(18,12,18,12)};
            dashboard.RowDefinitions.Add(new RowDefinition{Height=new GridLength(1,GridUnitType.Star)});
            dashboard.RowDefinitions.Add(new RowDefinition{Height=GridLength.Auto});
            var page=new StackPanel();
            var viewport=new ScrollViewer{
                Content=page,HorizontalContentAlignment=HorizontalAlignment.Stretch,
                HorizontalScrollBarVisibility=ScrollBarVisibility.Disabled,
                VerticalScrollBarVisibility=ScrollBarVisibility.Auto
            };
            Add(dashboard,viewport);
            var head=Columns(0,0,1,0);head.MinHeight=50;
            var logo=Artwork(new Int32Rect(18,9,73,43),33);logo.Margin=new Thickness(0,0,10,0);
            Add(head,logo);Add(head,Heading("Off Blocks",30),1);
            var title=Label("Control Centre",28,White,true);title.Margin=new Thickness(18,0,0,0);
            Add(head,new Border{Child=title,Margin=new Thickness(18,6,0,6),BorderThickness=new Thickness(1,0,0,0),BorderBrush=Ink(Line)},2);
            Add(head,SyncButton(),3);page.Children.Add(head);
            var warning=Box("#241E0E","#D99923",7);warning.Margin=new Thickness(0,10,0,15);warning.Height=43;
            var w=Row();w.Margin=new Thickness(15,0,0,0);w.Children.Add(CreateVectorIcon(Symbol.Shield,"#FFC456"));
            launchHint=Label("Select Verify to check the game in Edge.",16,"#FFC456",true);
            w.Children.Add(launchHint);
            warning.Child=w;page.Children.Add(warning);
            var cards=Columns(1,1);
            var planes=new Image[2];
            for(int i=0;i<2;i++){var card=Card(i,out planes[i]);card.Margin=new Thickness(i*8,0,(1-i)*8,15);Add(cards,card,i);}
            var checklist=Checklist();
            page.Children.Add(cards);page.Children.Add(checklist);
            var footer=Columns(0,0,0,1,0);footer.Margin=new Thickness(0,16,0,0);
            string[] actions={"Versions","Backups","Logs","Emergency stop"};
            Symbol[] symbols={Symbol.Layers,Symbol.Database,Symbol.Document,Symbol.Stop};
            for(int i=0;i<4;i++){
                var a=Control(actions[i],symbols[i],i<3,textSize:18);Toolbar[i]=a;a.Width=i==3?220:134;
                Add(footer,a,i==3?4:i);
            }
            Add(dashboard,footer,0,1);
            // Reserve space for text and preflight rows before growing the aircraft.
            dashboard.SizeChanged+=delegate {
                bool compact=dashboard.ActualHeight<720 || dashboard.ActualWidth<960;
                warning.Margin=compact?new Thickness(0,4,0,8):new Thickness(0,10,0,15);
                footer.Margin=new Thickness(0,compact?8:16,0,0);
                double reserved=head.ActualHeight+warning.Height+warning.Margin.Top+warning.Margin.Bottom
                    +checklist.ActualHeight+footer.ActualHeight+footer.Margin.Top;
                // Allow for card padding, headings, addresses, controls and the gap below.
                double available=dashboard.ActualHeight-reserved-166;
                foreach(var plane in planes)plane.MaxHeight=Math.Max(96,Math.Min(240,available));
            };
            Content=dashboard;
            ConnectControls();
            ConnectSync();
        }
    }
}
