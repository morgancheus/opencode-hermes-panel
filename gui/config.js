// Pure option normalization and embed CSS builder (no host services required).

const DEFAULTS = Object.freeze({
    port: 9120,
    hermesBin: "",
    autoStartGateway: true,
    width: 420,
    hideTopBar: true,
    alignContentTop: true,
    disableEdgeHoverMenu: true,
});

function toBool(value, fallback) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") {
        const s = value.trim().toLowerCase();
        if (s === "false" || s === "0" || s === "off" || s === "no") return false;
        if (s === "true" || s === "1" || s === "on" || s === "yes") return true;
    }
    return fallback;
}

function normalizeOptions(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const portNum = Number(src.port);
    const widthNum = Number(src.width);
    const hermesBin = typeof src.hermesBin === "string" ? src.hermesBin.trim() : "";
    return {
        port: Number.isFinite(portNum) && portNum >= 1 && portNum <= 65535 ? Math.floor(portNum) : DEFAULTS.port,
        hermesBin,
        autoStartGateway: toBool(src.autoStartGateway, DEFAULTS.autoStartGateway),
        width: Number.isFinite(widthNum) && widthNum >= 320 ? Math.floor(widthNum) : DEFAULTS.width,
        hideTopBar: toBool(src.hideTopBar, DEFAULTS.hideTopBar),
        alignContentTop: toBool(src.alignContentTop, DEFAULTS.alignContentTop),
        disableEdgeHoverMenu: toBool(src.disableEdgeHoverMenu, DEFAULTS.disableEdgeHoverMenu),
    };
}

// Best-effort CSS hooks into Hermes' webapp; every rule is harmless when the
// corresponding selector is absent in a future Hermes build.
function buildEmbedCss(options) {
    const opts = normalizeOptions(options);
    const rules = [];
    if (opts.hideTopBar) {
        rules.push("[data-panel-header]{display:none !important;}");
    }
    if (opts.alignContentTop) {
        rules.push('[data-slot="layout-cover"]{margin-top:0 !important;}');
    }
    if (opts.disableEdgeHoverMenu) {
        // The narrow Hermes layout renders 6px invisible edge strips
        // ([data-narrow-overlay-edge]) whose onMouseEnter slides the sessions
        // sidebar over the chat. Disabling pointer events keeps the sidebar
        // closed until an explicit control opens it, without touching Hermes'
        // global preferences.
        rules.push("[data-narrow-overlay-edge]{pointer-events:none !important;}");
    }
    return rules.join("\n");
}

module.exports = { DEFAULTS, normalizeOptions, buildEmbedCss };
