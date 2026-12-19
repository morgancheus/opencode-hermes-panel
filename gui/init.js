// Hermes panel for OpenCode Desktop — Psychoscript GUI plugin, contract 1.22.
// Shows the Hermes webapp (127.0.0.1:9120) in the plugin's own isolated web
// surface (Embeds + ui.embed) inside a bordered right dock: no browser tab strip
// or address bar, vertical Hermes tab on the panel's left edge, automatic
// gateway start, background warm-up and one-use launch-link sign-in.

const plugin = require("@opencode/plugin");
const { createHermes, RETRY_DELAYS, SESSION_TOKEN_JS } = require("./hermes");
const { normalizeOptions, buildEmbedCss } = require("./config");
const { panelContent, rail, dock, RAIL } = require("./view");

const INSET = 8;

module.exports = plugin.defineWindow((ctx) => {
    // ---- services (only documented contract 1.22 public APIs) -------------------
    const App = ctx.GetService("App");
    const Embeds = ctx.GetService("Embeds");
    const Process = ctx.GetService("Process");
    const Http = ctx.GetService("Http");
    const Console = ctx.GetService("Console");
    const Layout = ctx.GetService("Layout");
    const System = ctx.GetService("System");
    const rawOptions =
        (ctx.options && typeof ctx.options === "object" ? ctx.options : null) ||
        (App.PluginOptions ? App.PluginOptions() : {}) ||
        {};
    const options = normalizeOptions(rawOptions);
    const NARROW = options.width;
    const embedCss = buildEmbedCss(options);
    const hermes = createHermes({ App, Process, Http, options });
    const changed = ctx.CreateSignal();

    // ---- state ------------------------------------------------------------------
    let disposed = false;
    let open = false; // docked panel is visible
    let wide = false;
    let embedId = "";
    let embedAt = 0;
    let phase = "idle"; // idle | connecting | ready | error
    let error = "";
    let diag = [];
    let busy = false;
    let queued = ""; // deferred connect mode
    let windowWidth = 1200;
    let widthToken = 0;
    let watching = false;
    let checkingAuth = false;
    let styledEmbed = "";

    function fire() {
        if (!disposed) changed.Fire();
    }

    function nowMs() {
        try {
            return System.Now();
        } catch (e) {
            return 0;
        }
    }

    function metrics(winWidth) {
        const width = winWidth > 0 ? winWidth : windowWidth;
        const maxW = Math.max(320, width - 360 - INSET);
        const narrow = Math.min(NARROW, maxW);
        const wideW = Math.min(1100, Math.max(640, Math.round(width * 0.62)));
        return { narrow, wide: Math.min(Math.max(narrow + 120, wideW), maxW) };
    }

    function panelWidthNow() {
        const m = metrics(windowWidth);
        return wide ? m.wide : m.narrow;
    }

    function embedStatus() {
        if (!embedId) return "closed";
        try {
            const st = Embeds.State(embedId);
            return st && st.status ? st.status : "closed";
        } catch (e) {
            return "closed";
        }
    }

    function embedUrl() {
        if (!embedId) return "";
        try {
            const st = Embeds.State(embedId);
            return (st && typeof st.url === "string" && st.url) || "";
        } catch (e) {
            return "";
        }
    }

    function aliveStatus(s) {
        return s === "loading" || s === "ready";
    }

    function styleEmbed(id) {
        if (!id || styledEmbed === id || !embedCss) return;
        try {
            Embeds.InsertCss(id, embedCss);
            styledEmbed = id;
        } catch (e) {
            Console.Warn("hermes-panel: embed css inject failed", e);
        }
    }

    function dropEmbed() {
        if (embedId) {
            try {
                Embeds.Close(embedId);
            } catch (e) {}
            embedId = "";
            embedAt = 0;
        }
    }

    // ---- connection lifecycle ----------------------------------------------------

    // mode "open": reuse a live (or just created) embed; mode "reconnect": fresh
    // ticket and a new surface (old one stays on screen until the new is ready).
    async function connect(mode) {
        if (disposed) return;
        if (busy) {
            if (mode === "reconnect" || !queued) queued = mode;
            return;
        }
        busy = true;
        if (!embedId) {
            phase = "connecting";
            error = "";
            diag = [];
            fire();
        }
        try {
            if (typeof Embeds.Available === "function" && !Embeds.Available()) {
                phase = "error";
                error = "Встроенная web-поверхность недоступна в этой сборке.";
                diag = [];
                return;
            }
            const alive = aliveStatus(embedStatus());
            // A freshly created embed may still report "closed": do not recreate it,
            // or one open spends two `hermes webapp` launches.
            const recent = !!embedId && nowMs() - embedAt < 6000;
            if (mode !== "reconnect" && (alive || recent)) {
                phase = "ready";
                error = "";
                diag = [];
                return;
            }

            const keepOld = mode === "reconnect" && !!embedId && alive;
            if (!keepOld && embedId) {
                dropEmbed();
                phase = "connecting";
                error = "";
                diag = [];
                fire();
            }

            let up = await hermes.gatewayUp();
            if (disposed) return;
            if (!up && options.autoStartGateway) {
                hermes.startGateway();
                for (const delay of RETRY_DELAYS) {
                    await task.wait(delay);
                    if (disposed) return;
                    up = await hermes.gatewayUp();
                    if (up) break;
                }
            }
            if (!up) {
                phase = "error";
                error = "Hermes gateway не отвечает на 127.0.0.1:9120.";
                diag = [];
                return;
            }

            const link = await hermes.launchLink();
            if (disposed) return;
            if (!link.url) {
                phase = "error";
                error = "Не удалось получить ссылку входа: " + link.detail;
                diag = [];
                return;
            }

            // Build the new surface before closing the old one: a manual refresh
            // keeps the current page on screen instead of flashing a loader.
            let newId = "";
            try {
                newId = await Embeds.CreateAsync({
                    url: link.url,
                    title: "Hermes",
                    backgroundColor: "#0d0d0e",
                    css: embedCss || undefined,
                });
            } catch (e) {
                phase = "error";
                error = "Не удалось создать web-поверхность Hermes: " + String((e && e.message) || e);
                diag = [];
                return;
            }
            if (disposed) {
                try {
                    if (newId) Embeds.Close(newId);
                } catch (e) {}
                dropEmbed();
                return;
            }
            if (!newId) {
                phase = "error";
                error = "Не удалось создать web-поверхность Hermes.";
                diag = [];
                return;
            }
            const oldId = embedId;
            embedId = newId;
            styleEmbed(newId);
            embedAt = nowMs();
            phase = "ready";
            error = "";
            diag = [];
            if (oldId && oldId !== newId) {
                try {
                    Embeds.Close(oldId);
                } catch (e) {}
            }
        } catch (e) {
            if (!disposed) {
                Console.Warn("hermes-panel: connect failed", e);
                phase = "error";
                error = String((e && e.message) || e);
                diag = [];
            }
        } finally {
            busy = false;
            fire();
            if (!disposed && phase === "ready") task.delay(0.35, fire);
            if (queued && !disposed) {
                const next = queued;
                queued = "";
                task.defer(() => void connect(next));
            }
        }
    }

    function ensure() {
        if (disposed) return;
        if (busy) return;
        if (phase === "idle" || phase === "error") {
            void connect("open");
            return;
        }
        if (phase === "ready" && embedId && !aliveStatus(embedStatus()) && nowMs() - embedAt > 4000) {
            void connect("open");
        }
    }

    // ---- panel actions -----------------------------------------------------------

    function focusHermes() {
        if (disposed || !open || phase !== "ready" || !embedId) return;
        try {
            Layout.Focus("hermes-embed");
        } catch (e) {}
    }

    function openPanel() {
        if (disposed) return;
        if (!open) {
            open = true;
            fire();
        }
        ensure();
        task.delay(0.18, focusHermes);
    }

    function closePanel() {
        if (!open) return;
        open = false;
        fire();
    }

    function togglePanel() {
        if (open) closePanel();
        else openPanel();
    }

    function toggleWide() {
        wide = !wide;
        if (!open) {
            open = true;
            ensure();
        }
        fire();
        // Second layout pass: the native embed surface follows the new width.
        task.delay(0.25, fire);
    }

    function reauth() {
        if (disposed) return;
        if (!open) {
            open = true;
            fire();
        }
        void connect("reconnect");
    }

    // ---- watcher -----------------------------------------------------------------

    function withTimeout(promise, seconds, fallback) {
        return new Promise((resolve) => {
            let settled = false;
            const finish = (value) => {
                if (settled) return;
                settled = true;
                resolve(value);
            };
            task.delay(seconds, () => finish(fallback));
            try {
                Promise.resolve(promise).then(
                    (value) => finish(value),
                    () => finish(fallback),
                );
            } catch (e) {
                finish(fallback);
            }
        });
    }

    // The old Electron build re-signed in when the tab's webapp token expired.
    async function checkAuth() {
        if (disposed || checkingAuth || busy || !embedId || phase !== "ready" || !open) return;
        checkingAuth = true;
        try {
            if (embedStatus() !== "ready") return;
            if (embedUrl().indexOf(hermes.webappUrl) !== 0) return;
            const token = await withTimeout(Embeds.EvalAsync(embedId, SESSION_TOKEN_JS), 4, null);
            if (disposed || typeof token !== "string") return;
            if (!token) {
                task.defer(() => {
                    if (!disposed && open) void connect("reconnect");
                });
                return;
            }
            const res = await Http.FetchAsync({
                url: hermes.profilesUrl,
                method: "GET",
                headers: { "x-hermes-session-token": token },
                timeout: 5,
            });
            if (!disposed && (res.status === 401 || res.status === 403)) {
                task.defer(() => {
                    if (!disposed && open) void connect("reconnect");
                });
            }
        } catch (e) {
            // The embed is still loading or already closed: try again on the next tick.
        } finally {
            checkingAuth = false;
        }
    }


    function armWatch() {
        if (watching || disposed) return;
        watching = true;
        task.spawn(async () => {
            let tick = 0;
            while (!disposed) {
                await task.wait(5);
                if (disposed) return;
                tick++;
                if (phase === "ready" && embedId) {
                    const st = embedStatus();
                    if (!aliveStatus(st) && nowMs() - embedAt > 6000) {
                        void connect("open");
                        continue;
                    }
                    if (st === "ready" && styledEmbed !== embedId) styleEmbed(embedId);
                    if (open && st === "ready" && tick % 2 === 0) void checkAuth();
                }
            }
        });
    }

    // ---- contributions -----------------------------------------------------------

    ctx.AddCommand({
        id: "toggle",
        title: "Hermes: открыть или закрыть панель",
        group: "Hermes",
        bind: "mod+shift+h",
        run: togglePanel,
    });

    ctx.AddCommand({
        id: "wider",
        title: "Hermes: развернуть или сузить панель",
        group: "Hermes",
        run: toggleWide,
    });

    ctx.AddCommand({
        id: "reconnect",
        title: "Hermes: обновить вход",
        group: "Hermes",
        run: reauth,
    });

    // Window width for the narrow/wide calculations (invisible strip).
    ctx.AddSlot({
        id: "measure",
        at: "window.bottom",
        render: (view, props) => {
            if (props && typeof props.width === "number" && props.width > 0) {
                const w = props.width;
                if (Math.abs(w - windowWidth) >= 0.5) {
                    windowWidth = w;
                    const token = ++widthToken;
                    task.delay(0.1, () => {
                        if (token === widthToken) fire();
                    });
                }
            }
            return null;
        },
    });

    // Open panel dock in window.right: bordered rounded window, flush to the
    // main area (no rail column inside the dock). Closed: returns null (main
    // content full width).
    ctx.AddSlot({
        id: "dock",
        at: "window.right",
        order: 100,
        render: (view) => {
            if (!open) return null;
            const width = panelWidthNow();
            const content = panelContent({ phase, error, diag, embedId, busy, onRetry: reauth });
            return dock({ width, content });
        },
    });

    // Tab + buttons in the overlay layer (like the early versions): closed — at
    // the main window's right edge; open — flush to the plugin panel's left edge
    // (right = dock width, so the tab sits over the main window's right edge and
    // never creates a gap between the windows).
    ctx.AddSlot({
        id: "rail",
        at: "window.overlay",
        order: 100,
        render: (view) => {
            const width = panelWidthNow();
            return rail({
                open,
                wide,
                vertical: false,
                pinRight: open ? width + INSET : INSET,
                onToggle: togglePanel,
                onWide: toggleWide,
            });
        },
    });

    try {
        App.VisibilityChanged.Connect((visible) => {
            if (!disposed && visible && open) task.delay(0.12, focusHermes);
        });
    } catch (e) {}

    ctx.Disposing.Connect(() => {
        disposed = true;
        watching = false;
        dropEmbed();
    });

    armWatch();
    // Warm-up: start the gateway, get a one-use link and load the webapp while
    // the user is working in OpenCode, so the first open is immediate.
    task.delay(0.6, () => {
        if (disposed) return;
        task.spawn(async () => {
            if (disposed) return;
            if (!options.autoStartGateway) return;
            const up = await hermes.gatewayUp();
            if (disposed || up) return;
            hermes.startGateway();
        });
    });
});
