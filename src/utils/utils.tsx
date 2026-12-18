import type { esriJSON, Feature, GeoJsonFeatureCollection } from '../types/api';




export function geoJsonToEsriJson(geoJson: GeoJsonFeatureCollection) {

  if (geoJson.type !== "FeatureCollection") {
    throw new Error("Le GeoJSON doit être une FeatureCollection.");
  }

  const esriJson: esriJSON = {
    spatialReference: { wkid: 4326 }, 
    features: []
  };

  geoJson.features.forEach(feature => {
    if (feature.geometry.type !== "Point") {
      throw new Error("Seuls les points sont supportés par cette fonction.");
    }

    const esriFeature = {
      geometry: {
        x: feature.geometry.coordinates[0], 
        y: feature.geometry.coordinates[1], 
      },
      attributes: feature.properties
    };

    esriJson.features.push(esriFeature);
  });

  return esriJson;
}


// Affichage des résultats

export type FeatureKind = "address" | "poi" | "cadastre";

export const KIND_LABELS: Record<FeatureKind, string> = {
  address: "Adresse",
  poi: "Point d’intérêt",
  cadastre: "Parcelle cadastrale"
};

export const KIND_LABELS_PLURAL: Record<FeatureKind, string> = {
  address: "Adresses",
  poi: "Points d’intérêt",
  cadastre: "Parcelles cadastrales"
};

const COUNTRY = "Nouvelle-Calédonie";

const text = (value: unknown): string => (value === null || value === undefined ? "" : String(value).trim());

const joinParts = (parts: unknown[], separator: string): string =>
  parts.map(text).filter(Boolean).join(separator);

export const featureKind = (feature: Feature): FeatureKind => feature.attributes._type as FeatureKind;

/** Titre de la carte : « 18 Rue Boutmy », « Cimetière de Boulouparis », « Lot 145 » */
export function featureTitle(feature: Feature): string {
  const a = feature.attributes;
  if (featureKind(feature) === "cadastre" && text(a.lot)) {
    return `Lot ${text(a.lot)}`;
  }
  return text(a.name);
}

/** Ligne de localisation sous le titre : « 98800 Nouméa · Nouvelle-Calédonie » */
export function featurePlace(feature: Feature): string {
  const a = feature.attributes;
  switch (featureKind(feature)) {
    case "address":
      return joinParts([joinParts([a.postcode, a.city], " "), COUNTRY], " · ");
    case "cadastre":
      return joinParts([text(a.section) ? `Section ${text(a.section)}` : "", a.city], " · ");
    default:
      return joinParts([a.city, COUNTRY], " · ");
  }
}

/** Texte copié par le bouton principal de la carte */
export function featureCopyText(feature: Feature): string {
  const a = feature.attributes;
  switch (featureKind(feature)) {
    case "address":
      return joinParts([a.name, joinParts([a.postcode, a.city], " ")], ", ");
    case "cadastre":
      return joinParts([
        text(a.lot) ? `Lot ${text(a.lot)}` : text(a.name),
        text(a.section) ? `section ${text(a.section)}` : "",
        text(a.nic) ? `NIC ${text(a.nic)}` : "",
        a.city
      ], ", ");
    default:
      return joinParts([a.name, a.city], ", ");
  }
}

/** Libellé de l'étiquette posée au-dessus du marqueur sur la carte */
export function featureMarkerLabel(feature: Feature): string {
  const a = feature.attributes;
  if (featureKind(feature) === "cadastre" && text(a.lot)) {
    return joinParts([`Lot ${text(a.lot)}`, a.section], " · ");
  }
  return text(a.name);
}

/** « 22.233769° S, 166.432793° E » */
export function formatCoordinates(feature: Feature): string {
  const { x: lon, y: lat } = feature.geometry;
  return `${Math.abs(lat).toFixed(6)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lon).toFixed(6)}° ${lon < 0 ? "O" : "E"}`;
}

/** « -22.233769, 166.432793 » (valeur copiée, directement utilisable dans un outil cartographique) */
export function coordinatesToCopy(feature: Feature): string {
  const { x: lon, y: lat } = feature.geometry;
  return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}

/** Surface cadastrale « 0ha 15a 1ca » → « 0 ha 15 a 1 ca » et équivalent en m² */
export function parseSurface(raw: unknown): { label: string; squareMeters: number | null } {
  const value = text(raw);
  const match = value.match(/(\d+)\s*ha\s*(\d+)\s*a\s*(\d+)\s*ca/i);
  if (!match) {
    return { label: value, squareMeters: null };
  }
  const [ha, a, ca] = match.slice(1).map(Number);
  return {
    label: `${ha} ha ${a} a ${ca} ca`,
    squareMeters: ha * 10000 + a * 100 + ca
  };
}

/** « PRIVE » → « Privé », les autres valeurs sont mises en forme simplement */
export function formatTypologie(raw: unknown): string {
  const value = text(raw);
  if (!value) return "";
  if (value.toUpperCase() === "PRIVE") return "Privé";
  return value === value.toUpperCase() ? value.charAt(0) + value.slice(1).toLowerCase() : value;
}

/** Lien d'itinéraire vers la localisation */
export function routeUrl(feature: Feature): string {
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(coordinatesToCopy(feature).replace(" ", ""));
}
