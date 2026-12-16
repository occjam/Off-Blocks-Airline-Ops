using System;

namespace OffBlocks {
    // Build identity is independent of game release numbering and saved game state.
    public sealed class LocalBuild {
        internal readonly ReleaseInfo Release;
        public string GameVersion { get { return Release.Version; } }
        public string SourceRevision { get { return Release.GameCommit; } }
        public string IndexSha256 { get { return Release.Index; } }
        public string EnvironmentName { get; private set; }
        public string BuildId { get; private set; }

        internal LocalBuild(LocalServer.EnvironmentId target,ReleaseInfo release) {
            Release=release;
            EnvironmentName = target.ToString();
            // A new compilation gets a new module ID even when game files are unchanged.
            BuildId = EnvironmentName + "-" + typeof(LocalBuild).Module.ModuleVersionId.ToString("N");
        }

        internal string ResponseHeaders() {
            return "Cache-Control: no-store, no-cache, max-age=0, must-revalidate\r\n" +
                   "Pragma: no-cache\r\nExpires: Thu, 01 Jan 1970 00:00:00 GMT\r\n" +
                   "X-OffBlocks-Environment: " + EnvironmentName + "\r\n" +
                   "X-OffBlocks-Game-Version: " + GameVersion + "\r\n" +
                   "X-OffBlocks-Base-Commit: " + SourceRevision + "\r\n" +
                   "X-OffBlocks-Local-Build: " + BuildId + "\r\n" +
                   "X-OffBlocks-Reviewed-Index-SHA256: " + IndexSha256 + "\r\n";
        }
    }
}
