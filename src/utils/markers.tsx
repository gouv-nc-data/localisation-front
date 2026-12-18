import PictureMarkerSymbol from "@arcgis/core/symbols/PictureMarkerSymbol";
import type { FeatureKind } from "./utils";


export const MARKER_COLORS: Record<FeatureKind, string> = {
    address: "#0879b9",
    poi: "#e59a00",
    cadastre: "#172bb7"
};

const FONT_FAMILY = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const TEXT_COLOR = "#243340";

// ArcGIS dimensionne les symboles en points (1 px = 0.75 pt).
// Les images sont générées en double résolution pour rester nettes sur les écrans haute densité.
const PX_TO_PT = 0.75;
const RENDER_SCALE = 2;

// Géométrie du marqueur, en px (repère local, origine en haut à gauche)
const PIN = {
    address: { width: 40, height: 44, anchorY: 33.556, visibleTop: 2, labelGap: 9, labelFontSize: 13, labelHeight: 36 },
    round: { width: 40, height: 40, anchorY: 20, visibleTop: 7, labelGap: 10, labelFontSize: 12, labelHeight: 34 }
};

const LABEL_MARGIN = 10;
const LABEL_PADDING = 12;
const LABEL_MAX_LENGTH = 34;


let measureContext: CanvasRenderingContext2D | null | undefined;

const measureText = (value: string, fontSize: number): number => {
    if (measureContext === undefined) {
        measureContext = document.createElement("canvas").getContext("2d");
    }
    if (!measureContext) return value.length * fontSize * 0.6;
    measureContext.font = `700 ${fontSize}px ${FONT_FAMILY}`;
    return measureContext.measureText(value).width;
};

const escapeXml = (value: string): string =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const addressPin = (color: string): string => {
    // Goutte : un cercle de rayon 11 prolongé par une pointe, bordure blanche de 3 px et anneau de 2 px
    const path = "M20 33.556 L12.222 25.778 A11 11 0 1 1 27.778 25.778 Z";
    return `
        <ellipse cx="20" cy="37.5" rx="8" ry="2.2" fill="rgba(20,40,50,0.22)" filter="url(#blur)"/>
        <g filter="url(#shadow)">
            <path d="${path}" fill="none" stroke="${color}" stroke-width="10" stroke-linejoin="round"/>
            <path d="${path}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
            <path d="${path}" fill="${color}" stroke="${color}" stroke-width="0.5" stroke-linejoin="round"/>
        </g>
        <circle cx="20" cy="18" r="4" fill="#fff"/>`;
};

const roundPin = (color: string): string => `
    <g filter="url(#shadow)">
        <circle cx="20" cy="20" r="11.5" fill="none" stroke="${color}" stroke-width="3"/>
        <circle cx="20" cy="20" r="8.5" fill="none" stroke="#fff" stroke-width="3"/>
        <circle cx="20" cy="20" r="7" fill="${color}"/>
    </g>`;

const markerSvg = (kind: FeatureKind, label?: string) => {
    const geometry = kind === "address" ? PIN.address : PIN.round;
    const color = MARKER_COLORS[kind];

    let width = geometry.width;
    let height = geometry.height;
    let pinTop = 0;
    let labelSvg = "";

    if (label) {
        const text = label.length > LABEL_MAX_LENGTH ? label.slice(0, LABEL_MAX_LENGTH - 1).trimEnd() + "…" : label;
        const bubbleWidth = Math.ceil(measureText(text, geometry.labelFontSize)) + 2 * LABEL_PADDING;
        width = Math.max(geometry.width, bubbleWidth + 2 * LABEL_MARGIN);
        pinTop = LABEL_MARGIN + geometry.labelHeight + geometry.labelGap - geometry.visibleTop;
        height = pinTop + geometry.height;

        labelSvg = `
            <g filter="url(#labelShadow)">
                <rect x="${width / 2 - bubbleWidth / 2}" y="${LABEL_MARGIN}" width="${bubbleWidth}" height="${geometry.labelHeight}"
                      rx="9" fill="#fff" stroke="#dde6ea" stroke-width="1"/>
            </g>
            <text x="${width / 2}" y="${LABEL_MARGIN + geometry.labelHeight / 2}" text-anchor="middle" dominant-baseline="central"
                  font-family="${FONT_FAMILY}" font-size="${geometry.labelFontSize}" font-weight="700" fill="${TEXT_COLOR}">${escapeXml(text)}</text>`;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * RENDER_SCALE}" height="${height * RENDER_SCALE}" viewBox="0 0 ${width} ${height}">
        <defs>
            <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity="0.22"/></filter>
            <filter id="labelShadow" x="-20%" y="-40%" width="140%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#142a32" flood-opacity="0.16"/></filter>
            <filter id="blur"><feGaussianBlur stdDeviation="1.2"/></filter>
        </defs>
        ${labelSvg}
        <g transform="translate(${width / 2 - geometry.width / 2} ${pinTop})">
            ${kind === "address" ? addressPin(color) : roundPin(color)}
        </g>
    </svg>`;

    return { svg, width, height, anchorY: pinTop + geometry.anchorY };
};


const cache = new Map<string, PictureMarkerSymbol>();
const CACHE_LIMIT = 200;

/**
 * Symbole d'un résultat sur la carte.
 * Avec `label`, une étiquette (nom du résultat) est affichée au-dessus du marqueur.
 * Le point géographique correspond à la pointe de la goutte (adresses) ou au centre du rond (POI, cadastre).
 */
export function getMarkerSymbol(kind: FeatureKind, label?: string): PictureMarkerSymbol {
    const key = `${kind}|${label ?? ""}`;
    const cached = cache.get(key);
    if (cached) return cached;

    const { svg, width, height, anchorY } = markerSvg(kind, label);

    const symbol = new PictureMarkerSymbol({
        url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
        width: width * PX_TO_PT,
        height: height * PX_TO_PT,
        // Un décalage positif remonte le symbole : on aligne le point d'ancrage sur la coordonnée
        yoffset: (anchorY - height / 2) * PX_TO_PT
    });

    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, symbol);
    return symbol;
}
