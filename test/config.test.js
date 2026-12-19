const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULTS, normalizeOptions, buildEmbedCss } = require("../gui/config");

test("defaults are stable", () => {
    assert.deepEqual(normalizeOptions({}), DEFAULTS);
    assert.equal(normalizeOptions(null).port, 9120);
});

test("normalizes user options", () => {
    const o = normalizeOptions({
        port: "9234",
        width: "500",
        hermesBin: "  /opt/bin/hermes  ",
        autoStartGateway: "false",
        hideTopBar: "no",
        alignContentTop: 0,
        disableEdgeHoverMenu: "off",
    });
    assert.equal(o.port, 9234);
    assert.equal(o.width, 500);
    assert.equal(o.hermesBin, "/opt/bin/hermes");
    assert.equal(o.autoStartGateway, false);
    assert.equal(o.hideTopBar, false);
    assert.equal(o.alignContentTop, false);
    assert.equal(o.disableEdgeHoverMenu, false);
});

test("rejects invalid port/width and keeps fallback", () => {
    const o = normalizeOptions({ port: 70000, width: 100 });
    assert.equal(o.port, DEFAULTS.port);
    assert.equal(o.width, DEFAULTS.width);
});

test("builds embed css per options", () => {
    const all = buildEmbedCss({});
    assert.match(all, /data-panel-header/);
    assert.match(all, /layout-cover/);
    assert.match(all, /data-narrow-overlay-edge/);
    const none = buildEmbedCss({ hideTopBar: false, alignContentTop: false, disableEdgeHoverMenu: false });
    assert.equal(none, "");
});
