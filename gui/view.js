// Declarative UI nodes for hermes-panel (contract 1.22).
// Pure builders: all state and handlers arrive as arguments, nodes are never mutated.

const ui = require("@opencode/ui");

const BG = ui.hex("#0d0d0e");
const RAIL = 28;
const TAB_H = 176;
const INSET = 8;

// Solid palette for the rail buttons (opaque, no ghost/transparent fills).
const BTN = {
    fill: ui.hex("#1a1a1c"),
    activeFill: ui.hex("#222224"),
    hover: ui.hex("#262628"),
    press: ui.hex("#303032"),
    border: ui.hex("#ffffff22"),
};

function edgeButton(key, label, help, onPress, content) {
    return ui.box(
        {
            key,
            w: RAIL,
            h: RAIL,
            align: "center",
            justify: "center",
            fill: BTN.fill,
            hover: BTN.hover,
            press: BTN.press,
            border: BTN.border,
            borderWidth: 1,
            radius: 8,
            shadow: "raised",
            cursor: "pointer",
            focusable: true,
            role: "button",
            label,
            help,
            onPress,
        },
        content,
    );
}

// Vertical Hermes tab and the two small buttons under it. Always lives in the
// window.overlay layer (like the early versions): closed — at the right edge of
// the main window; open — flush against the left edge of the plugin panel, over
// the main window's right edge, so it never takes a layout column and leaves no
// gap between the dock and the main area.
function rail({ open, wide, vertical, pinRight, onToggle, onWide }) {
    const active = !!open;
    const props = {
        key: "hermes-rail",
        w: RAIL,
        align: "center",
        justify: "center",
        gap: 4,
    };
    if (vertical) {
        props.h = "full";
    } else {
        props.pin = { right: typeof pinRight === "number" ? pinRight : INSET, top: 44, bottom: INSET };
    }
    return ui.col(props, [
        ui.box(
            {
                key: "hermes-rail-tab",
                w: RAIL,
                h: TAB_H,
                center: true,
                radius: 8,
                corners: [8, 0, 0, 8],
                fill: active ? BTN.activeFill : BTN.fill,
                hover: BTN.hover,
                press: BTN.press,
                border: BTN.border,
                borderWidth: 1,
                shadow: "raised",
                cursor: "pointer",
                focusable: true,
                role: "button",
                label: active ? "Свернуть Hermes" : "Открыть Hermes",
                help: "Hermes (Mod+Shift+H)",
                onPress: onToggle,
            },
            [
                ui.text("Hermes", {
                    rotate: active ? -90 : 90,
                    size: 12,
                    weight: "medium",
                    noWrap: true,
                    selectable: false,
                    color: "text-base",
                }),
            ],
        ),
        edgeButton(
            "hermes-rail-wide",
            wide ? "Свернуть ширину Hermes" : "Развернуть Hermes шире",
            wide ? "Свернуть ширину Hermes" : "Развернуть Hermes шире",
            onWide,
            [ui.text(wide ? "⤡" : "⤢", { size: 12, color: "text-base" })],
        ),
    ]);
}

// Content of the docked panel: the plugin's own isolated web surface (ui.embed,
// no browser chrome at all) with loading/error placeholders.
function panelContent({ phase, error, diag, embedId, busy, onRetry }) {
    if (phase === "ready" && embedId) {
        return ui.embed({
            key: "hermes-embed",
            embed: embedId,
            w: "full",
            h: "full",
            grow: 1,
            minW: 0,
            minH: 0,
            radius: 9,
            label: "Hermes",
        });
    }
    if (phase === "error") {
        const lines = Array.isArray(diag) ? diag : [];
        const children = [
            ui.text(error || "Ошибка подключения к Hermes.", {
                key: "hermes-error-title",
                size: 13,
                color: "status-danger",
                textAlign: "center",
                w: "full",
                wrap: true,
            }),
        ];
        for (let i = 0; i < lines.length; i++) {
            children.push(
                ui.text(String(lines[i]), {
                    key: "hermes-error-diag-" + i,
                    size: 10,
                    mono: true,
                    color: "text-weak",
                    textAlign: "center",
                    w: "full",
                    wrap: true,
                    selectable: true,
                }),
            );
        }
        children.push(ui.button({ key: "hermes-retry", text: "Повторить", size: "small", disabled: busy, onPress: onRetry }));
        return ui.col({ key: "hermes-error", w: "full", h: "full", grow: 1, center: true, pad: 16, gap: 8, fill: BG }, children);
    }
    return ui.col({ key: "hermes-loading", w: "full", h: "full", grow: 1, center: true, pad: 16, gap: 8, fill: BG }, [
        ui.text("Hermes запускается…", { size: 13, color: "text-weak", textAlign: "center" }),
        ui.text("Поднимаю gateway и ссылку входа — обычно 10–15 секунд.", {
            size: 11,
            color: "text-weak",
            textAlign: "center",
        }),
        ui.progressBar({
            key: "hermes-progress",
            indeterminate: true,
            height: 3,
            w: 160,
            label: "Hermes запускается",
        }),
    ]);
}

// Open dock in window.right: one bordered, rounded window (like the main panel)
// with no rail column inside it — the open tab is drawn by the overlay rail
// flush to the panel's left edge, so the panel is flush to the main area. The
// inner row is inset by the 1 px border so the rounded frame stays visible
// around the rounded web surface.
function dock({ width, content }) {
    const contentW = Math.max(1, width - 2);
    return ui.row(
        {
            key: "hermes-dock",
            w: width + INSET,
            h: "full",
            minH: 0,
            align: "start",
            justify: "end",
            pb: INSET,
            pr: INSET,
            gap: 0,
        },
        [
            ui.col(
                {
                    key: "hermes-panel",
                    w: width,
                    h: "full",
                    minW: 0,
                    minH: 0,
                    shrink: false,
                    fill: "bg-base",
                    border: "border-base",
                    borderWidth: 1,
                    radius: 10,
                    shadow: "raised",
                },
                [
                    ui.row(
                        {
                            key: "hermes-panel-inner",
                            w: "full",
                            h: "full",
                            minH: 0,
                            align: "stretch",
                            gap: 0,
                            pad: 1,
                        },
                        [
                            ui.box(
                                {
                                    key: "hermes-content",
                                    w: contentW,
                                    h: "full",
                                    minW: 0,
                                    minH: 0,
                                },
                                [content],
                            ),
                        ],
                    ),
                ],
            ),
        ],
    );
}

module.exports = { panelContent, rail, dock, RAIL };
