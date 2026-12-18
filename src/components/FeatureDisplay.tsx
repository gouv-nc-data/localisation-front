import { useState } from "react";
import type { Feature } from "../types/api";

import { LuBadgeCheck, LuChevronDown, LuCodeXml, LuCopy, LuInfo, LuLayers, LuMapPin, LuRoute, LuShare } from "react-icons/lu";

import CopyValue from './CopyValue';
import InfoModal from './InfoModal';
import type { InfoTopic } from './InfoModal';
import { useToast } from '../contexts/ToastContext';
import type { FeatureKind } from '../utils/utils';
import {
    coordinatesToCopy,
    featureCopyText,
    featureKind,
    featurePlace,
    featureTitle,
    formatCoordinates,
    formatTypologie,
    parseSurface,
    routeUrl
} from '../utils/utils';


const BADGES: Record<FeatureKind, { icon: React.ReactNode, label: string, topic: InfoTopic, infoLabel: string }> = {
    address: {
        icon: <LuBadgeCheck size={16} aria-hidden="true" />,
        label: "Adresse certifiée",
        topic: "cert",
        infoLabel: "Comprendre la certification"
    },
    poi: {
        icon: <LuMapPin size={16} aria-hidden="true" />,
        label: "Point d’intérêt — il ne s’agit pas d’une adresse certifiée.",
        topic: "poi",
        infoLabel: "En savoir plus sur les points d’intérêt"
    },
    cadastre: {
        icon: <LuLayers size={16} aria-hidden="true" />,
        label: "Point cadastral — il ne s’agit pas d’une adresse certifiée.",
        topic: "cadastre",
        infoLabel: "En savoir plus sur les points cadastraux"
    }
};

const MAIN_ACTION_LABELS: Record<FeatureKind, string> = {
    address: "Copier l’adresse",
    poi: "Copier le lieu",
    cadastre: "Copier la référence"
};


interface CopyRowProps {
    value: string;
    copy?: string | number;
    label?: string;
}

/** Valeur accompagnée de son bouton de copie */
const CopyRow: React.FC<CopyRowProps> = ({ value, copy, label }) => (
    <div className="row-with-copy">
        <span>{value}</span>
        <CopyValue value={copy ?? value} label={label} />
    </div>
);

interface TechnicalEntryProps {
    label: string;
    value: string;
    copyable?: boolean;
}

const TechnicalEntry: React.FC<TechnicalEntryProps> = ({ label, value, copyable }) => (
    <div className="technical-entry">
        <div className="info-label">{label}</div>
        {copyable
            ? <CopyRow value={value} label={`Copier : ${label}`} />
            : <div className="row-with-copy"><span>{value}</span></div>}
    </div>
);

interface InfoPairProps {
    label: string;
    children: React.ReactNode;
    wide?: boolean;
    small?: boolean;
}

const InfoPair: React.FC<InfoPairProps> = ({ label, children, wide, small }) => (
    <div className={`info-pair ${wide ? "wide" : ""}`}>
        <dt>{label}</dt>
        <dd className={small ? "small" : ""}>{children}</dd>
    </div>
);


interface FeatureProps{
    feature: Feature
}

const FeatureDisplay: React.FC<FeatureProps> = ({feature}) => {

    const [topic, setTopic] = useState<InfoTopic | null>(null);
    const { copyText } = useToast();

    const attributes = feature.attributes;
    const kind = featureKind(feature);
    const badge = BADGES[kind];
    const title = featureTitle(feature);

    const handleShare = async () => {
        const info = `${featureCopyText(feature)}\n${coordinatesToCopy(feature)}`;
        if (navigator.share) {
            try {
                await navigator.share({ title, text: info });
            } catch {
                // Partage annulé par l'utilisateur
            }
        } else {
            copyText(info, "Informations copiées pour partage !");
        }
    };

    const surface = parseSurface(attributes.surf_cad);

    const coordinates = (
        <>
            <div className="info-label">Coordonnées géographiques</div>
            <CopyRow value={formatCoordinates(feature)}
                     copy={coordinatesToCopy(feature)}
                     label="Copier les coordonnées" />
            <div className="coord-description">Latitude, longitude • WGS84</div>
            <a className="act-btn act-btn--outline act-btn--block act-btn--route"
               href={routeUrl(feature)}
               target="_blank"
               rel="noopener noreferrer">
                <LuRoute size={18} aria-hidden="true" /> Obtenir un itinéraire <span className="external-mark" aria-hidden="true">↗</span>
            </a>
        </>
    );

    return(
        <article className="address-card selected">
            <h3 className="address-name">{title}</h3>
            <p className="address-location">{featurePlace(feature)}</p>

            <div className={`point-badge ${kind}`}>
                {badge.icon}
                <span>{badge.label}</span>
                <button type="button"
                        className="icon-button"
                        onClick={() => setTopic(badge.topic)}
                        aria-label={badge.infoLabel}>
                    <LuInfo size={16} aria-hidden="true" />
                </button>
            </div>

            {/** POI */}
            {kind === "poi" &&
                <dl className="info-grid">
                    <InfoPair label="Catégorie">{String(attributes.type ?? "")}</InfoPair>
                    <InfoPair label="Clé d’interopérabilité" small>{String(attributes.id ?? "")}</InfoPair>
                </dl>
            }

            <div className="actions">
                <button type="button"
                        className="act-btn act-btn--primary"
                        onClick={() => copyText(featureCopyText(feature), "Information copiée !")}>
                    <LuCopy size={16} aria-hidden="true" /> {MAIN_ACTION_LABELS[kind]}
                </button>
                <button type="button" className="act-btn act-btn--outline" onClick={handleShare}>
                    <LuShare size={16} aria-hidden="true" /> Partager
                </button>
            </div>

            <hr className="section-line" />

            {/** Cadastre */}
            {kind === "cadastre" &&
                <>
                    <h4 className="group-title">Informations cadastrales</h4>
                    <div className="info-label">Numéro d’inventaire cadastral (NIC)</div>
                    <CopyRow value={String(attributes.nic ?? "")} label="Copier le NIC" />

                    <dl className="info-grid">
                        <InfoPair label="Section">{String(attributes.section ?? "")}</InfoPair>
                        <InfoPair label="Lot">{String(attributes.lot ?? "")}</InfoPair>
                        <InfoPair label="Lotissement">
                            {attributes.lotissement
                                ? String(attributes.lotissement)
                                : <span className="muted-value">Non renseigné</span>}
                        </InfoPair>
                        <InfoPair label="Typologie">{formatTypologie(attributes.typologie)}</InfoPair>
                        <InfoPair label="Surface" wide>
                            {surface.label}
                            {surface.squareMeters !== null &&
                                <div className="land-area">Soit <strong>{surface.squareMeters.toLocaleString("fr-FR")} m²</strong></div>}
                        </InfoPair>
                    </dl>

                    <hr className="section-line" />
                </>
            }

            <h4 className="group-title">Localisation</h4>
            {coordinates}

            {/** Informations techniques */}
            <details className="technical-details">
                <summary>
                    <LuCodeXml size={16} aria-hidden="true" /> Informations techniques
                    <LuChevronDown className="technical-chevron" size={20} aria-hidden="true" />
                </summary>
                <div className="technical-inner">
                    {kind === "address" &&
                        <>
                            <TechnicalEntry label="Identifiant BAN" value={String(attributes.banId ?? "")} copyable />
                            <TechnicalEntry label="Clé d’interopérabilité" value={String(attributes.id ?? "")} copyable />
                        </>
                    }
                    {kind === "poi" &&
                        <>
                            <TechnicalEntry label="Type de point d’intérêt" value={String(attributes.type ?? "")} />
                            {!!attributes.category &&
                                <TechnicalEntry label="Catégorie d’origine" value={String(attributes.category)} />}
                            <TechnicalEntry label="Clé d’interopérabilité" value={String(attributes.id ?? "")} copyable />
                        </>
                    }
                    {kind === "cadastre" &&
                        <>
                            <TechnicalEntry label="NIC" value={String(attributes.nic ?? "")} copyable />
                            <TechnicalEntry label="Typologie (valeur d’origine)" value={String(attributes.typologie ?? "")} />
                        </>
                    }
                </div>
            </details>

            <InfoModal topic={topic} onClose={() => setTopic(null)} />
        </article>
    )
};


export default FeatureDisplay;
