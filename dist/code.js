"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
figma.showUI(__html__, { width: 320, height: 500, themeColors: true });
/* ── Helper: extract an RGBA hex from a Figma variable's resolved value ── */
function colorToHex(color) {
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
/* ── Helper: check if a value is a VariableAlias ── */
function isAlias(val) {
    return val !== null && typeof val === 'object' && val.type === 'VARIABLE_ALIAS';
}
/* ── Helper: resolve a color variable value, following alias chain ── */
function resolveColorValue(val, depth) {
    return __awaiter(this, void 0, void 0, function* () {
        if (depth > 10)
            return '#ffffff';
        if (isAlias(val)) {
            try {
                const target = yield figma.variables.getVariableByIdAsync(val.id);
                if (target) {
                    const targetModes = Object.keys(target.valuesByMode);
                    if (targetModes.length > 0) {
                        return resolveColorValue(target.valuesByMode[targetModes[0]], depth + 1);
                    }
                }
            }
            catch (_e) { /* skip */ }
            return '#ffffff';
        }
        if (val && typeof val === 'object' && 'r' in val) {
            return colorToHex(val);
        }
        return '#ffffff';
    });
}
/* ── Helper: resolve a float variable value, following alias chain ── */
function resolveFloatValue(val, depth) {
    return __awaiter(this, void 0, void 0, function* () {
        if (depth > 10)
            return 24;
        if (isAlias(val)) {
            try {
                const target = yield figma.variables.getVariableByIdAsync(val.id);
                if (target) {
                    const targetModes = Object.keys(target.valuesByMode);
                    if (targetModes.length > 0) {
                        return resolveFloatValue(target.valuesByMode[targetModes[0]], depth + 1);
                    }
                }
            }
            catch (_e) { /* skip */ }
            return 24;
        }
        if (typeof val === 'number')
            return val;
        return 24;
    });
}
/* ── Helper: get collection name by id ── */
function getCollectionName(collectionId) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const collection = yield figma.variables.getVariableCollectionByIdAsync(collectionId);
            return collection ? collection.name : 'Unknown';
        }
        catch (_e) {
            return 'Unknown';
        }
    });
}
figma.ui.onmessage = (msg) => __awaiter(void 0, void 0, void 0, function* () {
    /* ── Import single SVG ───────────────────────── */
    if (msg.type === 'import-svg') {
        const { svgString, name } = msg.payload;
        try {
            const node = figma.createNodeFromSvg(svgString);
            node.name = name;
            node.x = figma.viewport.center.x - node.width / 2;
            node.y = figma.viewport.center.y - node.height / 2;
            figma.currentPage.selection = [node];
            figma.viewport.scrollAndZoomIntoView([node]);
            figma.notify(`Imported ${name}`);
        }
        catch (error) {
            figma.notify('Error importing SVG', { error: true });
            console.error(error);
        }
    }
    /* ── Import multiple SVGs at once ───────────── */
    else if (msg.type === 'import-svg-batch') {
        const items = msg.payload;
        const nodes = [];
        let offsetX = figma.viewport.center.x - ((items.length - 1) * 40) / 2;
        const baseY = figma.viewport.center.y;
        for (const item of items) {
            try {
                const node = figma.createNodeFromSvg(item.svgString);
                node.name = item.name;
                node.x = offsetX;
                node.y = baseY - node.height / 2;
                offsetX += node.width + 24;
                nodes.push(node);
            }
            catch (error) {
                console.error(`Failed to import ${item.name}`, error);
            }
        }
        if (nodes.length > 0) {
            figma.currentPage.selection = nodes;
            figma.viewport.scrollAndZoomIntoView(nodes);
            figma.notify(`Imported ${nodes.length} icon${nodes.length > 1 ? 's' : ''}`);
        }
        else {
            figma.notify('No icons could be imported', { error: true });
        }
    }
    /* ── Fetch local color variables ────────────── */
    else if (msg.type === 'get-color-variables') {
        try {
            const vars = yield figma.variables.getLocalVariablesAsync('COLOR');
            const mapped = yield Promise.all(vars.map((v) => __awaiter(void 0, void 0, void 0, function* () {
                let hex = '#ffffff';
                try {
                    const modeIds = Object.keys(v.valuesByMode);
                    if (modeIds.length > 0) {
                        hex = yield resolveColorValue(v.valuesByMode[modeIds[0]], 0);
                    }
                }
                catch (_) { /* skip unresolvable */ }
                const collectionName = yield getCollectionName(v.variableCollectionId);
                return { id: v.id, name: v.name, hex, collectionName };
            })));
            figma.ui.postMessage({ type: 'color-variables', payload: mapped });
        }
        catch (error) {
            figma.ui.postMessage({ type: 'color-variables', payload: [] });
            console.error(error);
        }
    }
    /* ── Fetch local float (size) variables ─────── */
    else if (msg.type === 'get-size-variables') {
        try {
            const vars = yield figma.variables.getLocalVariablesAsync('FLOAT');
            const mapped = yield Promise.all(vars.map((v) => __awaiter(void 0, void 0, void 0, function* () {
                let value = 24;
                try {
                    const modeIds = Object.keys(v.valuesByMode);
                    if (modeIds.length > 0) {
                        value = yield resolveFloatValue(v.valuesByMode[modeIds[0]], 0);
                    }
                }
                catch (_) { /* skip */ }
                const collectionName = yield getCollectionName(v.variableCollectionId);
                return { id: v.id, name: v.name, value, collectionName };
            })));
            figma.ui.postMessage({ type: 'size-variables', payload: mapped });
        }
        catch (error) {
            figma.ui.postMessage({ type: 'size-variables', payload: [] });
            console.error(error);
        }
    }
    /* ── Close ──────────────────────────────────── */
    else if (msg.type === 'close') {
        figma.closePlugin();
    }
});
