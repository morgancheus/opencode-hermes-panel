// Hermes runtime bridge: gateway health, one-use launch links and auth helpers.
// Uses only documented contract 1.22 services passed in by init.js: Process, Http, App.

const RETRY_DELAYS = [0.5, 1, 2, 4, 8];
const SESSION_TOKEN_JS =
    'sessionStorage.getItem("hermes.webapp.session.v1:" + JSON.stringify([location.origin, ""])) || ""';

// Pure helpers (also unit-tested in plain Node).
function homeFromDataDir(dataDir, isWindows) {
    if (typeof dataDir !== "string" || !dataDir) return "";
    if (isWindows) {
        const match = dataDir.match(/^(.*?)\\AppData\\(?:Roaming|Local)\\?/i);
        return match ? match[1] : "";
    }
    const idx = dataDir.indexOf("/Library/Application Support/");
    if (idx > 0) return dataDir.slice(0, idx);
    // Linux layouts: <home>/.local/share/<app>/... or <home>/.config/<app>/...
    const m = dataDir.match(/^(.*?)\/(?:\.local\/share|\.config)\//);
    return m ? m[1] : "";
}

function buildEnv(home, isWindows) {
    if (isWindows) {
        return { HOME: home, USERPROFILE: home };
    }
    return {
        HOME: home,
        PATH: [
            home + "/.local/bin",
            home + "/.local/node/bin",
            "/opt/homebrew/bin",
            "/usr/local/bin",
            "/usr/bin",
            "/bin",
            "/usr/sbin",
            "/sbin",
        ].join(":"),
    };
}

function resolveHermesBinary(home, isWindows, custom) {
    if (typeof custom === "string" && custom.trim()) return custom.trim();
    return isWindows ? home + "\\.local\\bin\\hermes" : home + "/.local/bin/hermes";
}

function webappUrls(port) {
    const base = "http://127.0.0.1:" + port + "/";
    return { url: base, profilesUrl: base + "api/profiles" };
}

function createHermes({ App, Process, Http, options }) {
    const isWindows = App.Platform === "windows";
    const opts = options || {};
    const port = opts.port || 9120;
    const urls = webappUrls(port);
    const autoStart = opts.autoStartGateway !== false;
    const customBin = typeof opts.hermesBin === "string" ? opts.hermesBin : "";
    let envInfo = null;
    let envPromise = null;

    // The GUI process may not inherit the shell's HOME or PATH. Derive the
    // user's home from the app's per-plugin data dir, falling back to a short
    // shell probe when the layout is not recognized.
    async function resolveEnv() {
        if (envInfo) return envInfo;
        if (envPromise) return envPromise;
        envPromise = (async () => {
            let dataDir = "";
            try {
                dataDir = App.PluginDataDir ? App.PluginDataDir() : "";
            } catch (e) {}
            let home = homeFromDataDir(dataDir, isWindows);
            if (!home) {
                try {
                    const probe = isWindows
                        ? {
                              program: "cmd.exe",
                              args: ["/d", "/s", "/c", "echo %USERPROFILE%"],
                              timeout: 3000,
                          }
                        : {
                              program: "/bin/sh",
                              args: ["-c", 'printf "%s" "$HOME"'],
                              timeout: 3000,
                          };
                    const out = await Process.RunAsync(probe);
                    home = String((out && out.stdout) || "")
                        .trim()
                        .replace(/[\r\n]+$/, "");
                } catch (e) {}
            }
            if (!home) return null;
            envInfo = {
                home,
                hermes: resolveHermesBinary(home, isWindows, customBin),
                env: buildEnv(home, isWindows),
            };
            return envInfo;
        })();
        try {
            return await envPromise;
        } finally {
            envPromise = null;
        }
    }

    function processSpec(args, options, env) {
        const o = options || {};
        if (isWindows) {
            const bin = typeof customBin === "string" && customBin.trim() ? customBin.trim() : "hermes";
            return {
                program: "cmd.exe",
                args: ["/d", "/s", "/c", bin + " " + args.join(" ")],
                env: env.env,
                timeout: o.timeout,
                detached: o.detached,
            };
        }
        return {
            program: env.hermes,
            args,
            cwd: env.home,
            env: env.env,
            timeout: o.timeout,
            detached: o.detached,
        };
    }

    async function gatewayUp() {
        try {
            const res = await Http.FetchAsync({ url: urls.url, method: "GET", timeout: 2 });
            return res.status > 0 && res.status < 500;
        } catch (e) {
            return false;
        }
    }

    function startGateway() {
        if (!autoStart) return;
        resolveEnv()
            .then((env) => {
                if (!env) return;
                try {
                    Process.Spawn(processSpec(["gateway", "run", "--quiet"], { detached: true }, env));
                } catch (e) {
                    // A failed spawn surfaces as a gateway timeout in the caller.
                }
            })
            .catch(() => {});
    }

    async function launchLink() {
        const env = await resolveEnv();
        if (!env) return { detail: "не удалось определить домашний каталог" };
        let out;
        try {
            out = await Process.RunAsync(
                processSpec(["webapp", "--no-open", "--skip-build"], { timeout: 120 }, env),
            );
        } catch (e) {
            return { detail: String((e && e.message) || e) };
        }
        const text = (out.stdout || "") + "\n" + (out.stderr || "");
        const match = text.match(/https?:\/\/[^\s#"]+\/webapp\/launch#ticket=[A-Za-z0-9_-]+/);
        if (match) return { url: match[0] };
        return { detail: out.error || text.trim().slice(0, 200) || "no launch link" };
    }

    return {
        gatewayUp,
        startGateway,
        launchLink,
        webappUrl: urls.url,
        profilesUrl: urls.profilesUrl,
        autoStartGateway: autoStart,
    };
}

module.exports = {
    createHermes,
    RETRY_DELAYS,
    SESSION_TOKEN_JS,
    homeFromDataDir,
    buildEnv,
    resolveHermesBinary,
    webappUrls,
};
