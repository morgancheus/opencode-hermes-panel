const test = require("node:test");
const assert = require("node:assert/strict");
const {
    homeFromDataDir,
    buildEnv,
    resolveHermesBinary,
    webappUrls,
} = require("../gui/hermes");

test("detects macOS home from Application Support data dir", () => {
    assert.equal(
        homeFromDataDir("/Users/alice/Library/Application Support/rune-opencode.stable/plugin-data/hermes-panel", false),
        "/Users/alice",
    );
});

test("detects Windows home from AppData data dir", () => {
    assert.equal(
        homeFromDataDir("C:\\Users\\alice\\AppData\\Roaming\\rune-opencode.stable\\plugin-data\\hermes-panel", true),
        "C:\\Users\\alice",
    );
});

test("detects Linux home from .local/share or .config", () => {
    assert.equal(homeFromDataDir("/home/alice/.local/share/rune-opencode-stable/plugin-data/hermes-panel", false), "/home/alice");
    assert.equal(homeFromDataDir("/home/alice/.config/rune-opencode/plugin-data/hermes-panel", false), "/home/alice");
    assert.equal(homeFromDataDir("/private/tmp/isolated/plugin-data", false), "");
});

test("builds environment and Hermes binary path", () => {
    const env = buildEnv("/Users/alice", false);
    assert.equal(env.HOME, "/Users/alice");
    assert.match(env.PATH, /\/Users\/alice\/\.local\/bin/);
    assert.equal(resolveHermesBinary("/Users/alice", false, ""), "/Users/alice/.local/bin/hermes");
    assert.equal(resolveHermesBinary("/Users/alice", false, "/custom/hermes"), "/custom/hermes");
    assert.equal(resolveHermesBinary("C:\\Users\\alice", true, ""), "C:\\Users\\alice\\.local\\bin\\hermes");
});

test("builds webapp urls for configured port", () => {
    assert.deepEqual(webappUrls(9120), {
        url: "http://127.0.0.1:9120/",
        profilesUrl: "http://127.0.0.1:9120/api/profiles",
    });
});
