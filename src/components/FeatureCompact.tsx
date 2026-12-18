import type { Feature } from "../types/api";

import { LuChevronRight, LuLayers, LuMapPin } from "react-icons/lu";
import { KIND_LABELS, featureKind, featurePlace, featureTitle } from '../utils/utils';


interface FeatureCompactProps {
    feature: Feature;
    onSelect: (feature: Feature) => void;
}

/** Résultat secondaire : version condensée, un clic le passe en résultat détaillé */
const FeatureCompact: React.FC<FeatureCompactProps> = ({ feature, onSelect }) => {

    const kind = featureKind(feature);
    const Icon = kind === "cadastre" ? LuLayers : LuMapPin;
    // Pour un point d'intérêt, le type (« Cimetière ») est plus parlant que le libellé générique
    const category = kind === "poi" && feature.attributes.type ? String(feature.attributes.type) : KIND_LABELS[kind];

    return (
        <button type="button"
                className={`compact-card compact-card--${kind}`}
                onClick={() => onSelect(feature)}>
            <Icon className="compact-icon" size={18} aria-hidden="true" />
            <span className="compact-main">
                <strong>{featureTitle(feature)}</strong>
                <small>{category} · {featurePlace(feature)}</small>
            </span>
            <LuChevronRight className="arrow" size={18} aria-hidden="true" />
        </button>
    );
};


export default FeatureCompact;
