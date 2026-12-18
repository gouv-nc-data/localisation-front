import { useRef, useEffect, useState } from "react";
import Map from "@arcgis/core/Map.js";
import MapView from "@arcgis/core/views/MapView.js";
import { useResultContext } from '../contexts/ResultContext';


import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import Point from "@arcgis/core/geometry/Point.js";
import Graphic from "@arcgis/core/Graphic";

import { LuChevronLeft, LuCrosshair, LuMapPin, LuMinus, LuPlus } from "react-icons/lu";

import esriConfig from "@arcgis/core/config.js";

import { featureKind, featureMarkerLabel } from "../utils/utils";
import type { FeatureKind } from "../utils/utils";
import { MARKER_COLORS, getMarkerSymbol } from "../utils/markers";

esriConfig.portalUrl = "https://dtsi-sgt.maps.arcgis.com";


type MapMode = "plan" | "satellite";

const BASEMAPS: Record<MapMode, string> = {
    plan: "topo",
    satellite: "hybrid"
};

const applyBasemap = (map: Map, mode: MapMode) => {
    map.basemap = BASEMAPS[mode];
};

const HOME_CENTER = [165.995, -20.85];
const HOME_ZOOM = 8;
const RESULT_ZOOM = 20;

const LEGEND_LABELS: Record<FeatureKind, string> = {
    address: "Adresses",
    poi: "Points d’intérêt",
    cadastre: "Points cadastraux"
};

const SELECTED_CAPTIONS: Record<FeatureKind, string> = {
    address: "Position de l’adresse sélectionnée",
    poi: "Point d’intérêt sélectionné",
    cadastre: "Parcelle cadastrale sélectionnée"
};


const Carte: React.FC = () => {

    const { selection, goTo, toggleGoTo, isSidebarOpen, toggleSidebar, setSelectedFeature, selectedFeature, activeFeature } = useResultContext();
    
    
    const mapRef = useRef<HTMLDivElement>(null);
    const viewRef = useRef<MapView | null>(null);
    const graphicsLayerRef = useRef<GraphicsLayer | null>(null);
    const appliedMode = useRef<MapMode>("plan");

    const [mapMode, setMapMode] = useState<MapMode>("plan");


    const selectionRef = useRef(selection);
    useEffect(() => {
        selectionRef.current = selection;
    }, [selection]);


    // Au montage du composant
     useEffect(() => {
        if (!mapRef.current) return;

         
        const map = new Map({
            basemap: BASEMAPS.plan
        });

        const view = new MapView({
            container: mapRef.current,
            map: map,
            zoom: HOME_ZOOM,
            center: HOME_CENTER,
        });

        const handle = view.on("click", async (evt) => {
            const response = await view.hitTest(evt.screenPoint, { include: [graphicsLayer] });
            const hit = response.results.find(
                (r): r is __esri.GraphicHit => r.type === "graphic"
            );
            if (!hit){
                setSelectedFeature(null);
                return;
            }

            const detectedId = hit.graphic.attributes.id;
            const ft = selectionRef.current.features.find(   // lit la valeur à jour
                (f) => f.attributes.id === detectedId
            );
            if (ft) setSelectedFeature(ft);
        });
    
        const graphicsLayer = new GraphicsLayer();
        
        // Les contrôles (zoom, type de carte, recentrage) sont gérés par l'interface de l'application,
        // seule l'attribution du fond de carte reste affichée par ArcGIS
        view.ui.components = ["attribution"];

        viewRef.current = view;
        graphicsLayerRef.current = graphicsLayer;
        viewRef.current?.map?.add(graphicsLayerRef.current);


        return () => {
            handle.remove();
            if (view) view.destroy();
            if (viewRef.current) viewRef.current.destroy();
            appliedMode.current = "plan";
        };

    }, []);


    // Quand le type de carte (plan / satellite) change
    useEffect(() => {
        const map = viewRef.current?.map;
        if (!map || appliedMode.current === mapMode) return;

        applyBasemap(map, mapMode);
        appliedMode.current = mapMode;
    }, [mapMode]);


    // Quand la sélection ou le résultat actif change : redessine les marqueurs
    useEffect(() => {
        const layer = graphicsLayerRef.current;
        if (!viewRef.current || !layer) return;

        layer.removeAll();

        // Le résultat actif est dessiné en dernier pour passer au-dessus des autres marqueurs
        const ordered = [
            ...selection.features.filter((ft) => ft !== activeFeature),
            ...selection.features.filter((ft) => ft === activeFeature)
        ];

        ordered.forEach((ft) => {
            const point = new Point({
                longitude: ft.geometry.x as number,
                latitude: ft.geometry.y as number,
                spatialReference: { wkid: 4326 }
            });

            const pointGraphic = new Graphic({
                geometry: point,
                symbol: getMarkerSymbol(
                    featureKind(ft),
                    ft === activeFeature ? featureMarkerLabel(ft) : undefined
                ),
                attributes:{"id":ft.attributes.id}
            });

            layer.add(pointGraphic);
        });

    },[selection, activeFeature])

    // Quand la sélection change : recentre la carte
    useEffect(() => {
        if (!viewRef.current || !selection || !selection.features[0]) return;

        toggleGoTo();

    },[selection])

    // Recentre la carte sur le résultat sélectionné, sur l'ensemble des résultats, ou sur le territoire
    const goToSelection = () => {
        const view = viewRef.current;
        if (!view) return;

        if(selectedFeature){
            const point = new Point({
                longitude: selectedFeature.geometry.x,
                latitude: selectedFeature.geometry.y,
                spatialReference: { wkid: 4326 }
            });

            view.goTo({
                target: point,
                zoom: RESULT_ZOOM
            });
        }else if (selection.features.length > 1){
            view.goTo(graphicsLayerRef.current?.graphics);
        }else if (selection.features.length === 1){
            view.goTo({
                target: graphicsLayerRef.current?.graphics,
                zoom: RESULT_ZOOM
            });
        }else{
            view.goTo({
                center: HOME_CENTER,
                zoom: HOME_ZOOM
            });
        }
    };

    //goTo
    useEffect(() => {
        if (!viewRef.current || !selection || !goTo) return;

        goToSelection();
        toggleGoTo();
    },[goTo])

    const zoomBy = (step: number) => {
        const view = viewRef.current;
        if (!view) return;
        view.goTo({ zoom: view.zoom + step }, { duration: 250 });
    };


    const kinds = Array.from(new Set(selection.features.map(featureKind)));
    const showLegend = kinds.includes("poi") || kinds.includes("cadastre");

    let caption = "";
    if (activeFeature) {
        caption = selectedFeature || selection.features.length === 1
            ? SELECTED_CAPTIONS[featureKind(activeFeature)]
            : `${selection.features.length} résultats affichés sur la carte`;
    }

    return (
        <section className="map-panel" aria-label="Carte de localisation">
            <div className="mapView" ref={mapRef}></div>

            {caption &&
                <div className="map-top-caption">
                    <LuMapPin size={16} aria-hidden="true" />
                    <span className="map-caption-text">{caption}</span>
                </div>
            }

            <div className="map-controls-top">
                <div className="map-mode" role="group" aria-label="Type de carte">
                    <button type="button"
                            className={mapMode === "plan" ? "active" : ""}
                            aria-pressed={mapMode === "plan"}
                            onClick={() => setMapMode("plan")}>
                        Plan
                    </button>
                    <button type="button"
                            className={mapMode === "satellite" ? "active" : ""}
                            aria-pressed={mapMode === "satellite"}
                            onClick={() => setMapMode("satellite")}>
                        Satellite
                    </button>
                </div>
            </div>

            <div className="map-tools">
                <div className="map-tool-stack">
                    <button type="button" className="map-tool" title="Zoom avant" aria-label="Zoom avant" onClick={() => zoomBy(1)}>
                        <LuPlus size={19} aria-hidden="true" />
                    </button>
                    <button type="button" className="map-tool" title="Zoom arrière" aria-label="Zoom arrière" onClick={() => zoomBy(-1)}>
                        <LuMinus size={19} aria-hidden="true" />
                    </button>
                </div>
                <div className="map-tool-stack">
                    <button type="button" className="map-tool" title="Recentrer sur la localisation" aria-label="Recentrer sur la localisation" onClick={goToSelection}>
                        <LuCrosshair size={19} aria-hidden="true" />
                    </button>
                </div>
            </div>

            <button type="button"
                    className={`panel-toggle ${isSidebarOpen ? "" : "collapsed"}`}
                    onClick={toggleSidebar}
                    title={isSidebarOpen ? "Masquer la fiche" : "Afficher la fiche"}
                    aria-label={isSidebarOpen ? "Masquer la fiche" : "Afficher la fiche"}
                    aria-expanded={isSidebarOpen}>
                <LuChevronLeft size={18} aria-hidden="true" />
            </button>

            {showLegend &&
                <div className="domain-legend" aria-label="Légende de la carte">
                    {kinds.map((kind) => (
                        <span key={kind} className="legend-item">
                            <span className="legend-dot" style={{ ["--dot" as string]: MARKER_COLORS[kind] }}></span>
                            {LEGEND_LABELS[kind]}
                        </span>
                    ))}
                </div>
            }
        </section>
    );
};


export default Carte;
