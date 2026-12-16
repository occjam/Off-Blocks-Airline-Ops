using System;
using System.IO;
using System.Threading;

namespace OffBlocks {
    public sealed partial class ControlCentreWindow {
        // Dispatcher owns session slots. A cancelled slot remains occupied until
        // the verifier has unwound, so late results cannot enter a later run.
        private readonly VerificationSession[] sessions=new VerificationSession[2];
        private sealed class VerificationSession : IDisposable {
            internal readonly string Id=Guid.NewGuid().ToString("N");
            internal readonly string ProfilePath;
            internal readonly CancellationTokenSource Stop;
            internal string Reason;

            internal VerificationSession(LocalServer.EnvironmentId target,CancellationToken lifetime) {
                // A fresh sibling of the game profiles is used only for this run.
                ProfilePath=Path.Combine(Path.GetFullPath(Path.Combine(Path.GetDirectoryName(typeof(BrowserManager).Assembly.Location),"..","..","Checks")),
                    Id);
                Stop=CancellationTokenSource.CreateLinkedTokenSource(lifetime,CancellationToken.None);
                Stop.CancelAfter(TimeSpan.FromMinutes(5));
            }
            public void Dispose() { Stop.Dispose(); }
        }

        private CancellationToken VerificationToken(int j) {
            return sessions[j].Stop.Token;
        }

        private void SessionLog(int j,string message) {
            Record(j,"Verification "+sessions[j].Id+" | "+message);
        }

        private void CancelVerification(int j,string reason) {
            var session=sessions[j];
            if(session==null || session.Stop.IsCancellationRequested)return;
            session.Reason=reason;
            SessionLog(j,reason);
            session.Stop.Cancel();
        }

        private void EndVerification(int j,string outcome,bool interrupted) {
            var session=sessions[j];
            if(session.Stop.IsCancellationRequested)outcome=session.Reason ?? "Five-minute timeout.";
            if(!closed && (session.Stop.IsCancellationRequested || interrupted)) {
                for(int i=0;i<5;i++) {
                    indicators[i,j].Generation++;
                    PaintCheck(i,j,PreflightState.Recheck,outcome+" Run verification again.");
                }
            }
            SessionLog(j,outcome);
            sessions[j]=null;
            session.Dispose();
            verifying[j]=false;
            if(!closed) { RefreshVerification(j); RefreshServers(); }
        }
    }
}
