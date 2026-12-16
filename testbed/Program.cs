using System;
using System.Reflection;
using System.Diagnostics;
using System.IO.MemoryMappedFiles;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Interop;
using System.Windows;
[assembly:AssemblyTitle("Off Blocks Control Centre")]
[assembly:AssemblyProduct("Off Blocks Control Centre")]
[assembly:AssemblyDescription("Local play and live Edge verification")]
[assembly:AssemblyVersion("0.8.1.0")]
[assembly:AssemblyFileVersion("0.8.1.0")]
namespace OffBlocks {
    internal static class Program {
        private const string InstanceName = @"Local\OffBlocks.ControlCentre";

        [DllImport("user32.dll")]
        private static extern bool AllowSetForegroundWindow(int processId);

        [DllImport("user32.dll")]
        private static extern bool ShowWindow(IntPtr window, int command);

        private static void ActivateExisting(Window main) {
            if (!main.IsVisible) return;
            const int restore = 9; // SW_RESTORE returns to the previous window state.
            if (main.WindowState == WindowState.Minimized)
                ShowWindow(new WindowInteropHelper(main).Handle, restore);
            Window target = main;
            foreach (Window panel in main.OwnedWindows) {
                if (panel.IsVisible) { target = panel; break; }
            }
            if (target.WindowState == WindowState.Minimized)
                ShowWindow(new WindowInteropHelper(target).Handle, restore);
            target.Activate();
        }

        [STAThread]
        private static void Main() {
            // Create the local signal before taking the lock to catch rapid launches.
            using (var request = new EventWaitHandle(false, EventResetMode.AutoReset, InstanceName+".Activate"))
            using (var mapping = MemoryMappedFile.CreateOrOpen(InstanceName+".Owner", sizeof(int)))
            using (var owner = mapping.CreateViewAccessor(0, sizeof(int)))
            using (var gate = new Mutex(false, InstanceName+".Gate")) {
                bool first;
                try { first = gate.WaitOne(0); }
                catch (AbandonedMutexException) { first = true; }
                if (!first) {
                    int pid = owner.ReadInt32(0);
                    if (pid > 0) AllowSetForegroundWindow(pid);
                    request.Set();
                    return;
                }
                try {
                    using (var process = Process.GetCurrentProcess()) owner.Write(0, process.Id);
                    var application = new Application { ShutdownMode = ShutdownMode.OnMainWindowClose };
                    var window = new ControlCentreWindow();
                    var dispatcher = window.Dispatcher;
                    var listener = ThreadPool.RegisterWaitForSingleObject(request, delegate {
                        if (!dispatcher.HasShutdownStarted)
                            dispatcher.BeginInvoke(new Action(delegate { ActivateExisting(window); }));
                    }, null, Timeout.Infinite, false);
                    try { application.Run(window); }
                    finally { listener.Unregister(null); }
                } finally {
                    owner.Write(0, 0);
                    gate.ReleaseMutex();
                }
            }
        }
    }
}


