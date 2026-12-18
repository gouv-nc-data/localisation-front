import { useEffect, useRef } from "react";
import { useResultContext } from '../contexts/ResultContext';

import { LuChevronDown } from "react-icons/lu";

import Autocomplete from "./Autocomplete";
import FeatureDisplay from "./FeatureDisplay";
import FeatureCompact from "./FeatureCompact";


const HINT = "Recherchez une adresse, un lieu ou une parcelle cadastrale.";


const Panneau: React.FC = () => {

  const { selection, activeFeature, handleFeature, hasSearched, isSidebarOpen, toggleSidebar } = useResultContext();
  const panelRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const features = selection.features;
  const otherFeatures = features.filter((ft) => ft !== activeFeature);

  // Le résultat détaillé est toujours affiché en haut du panneau
  // (le défilement porte sur le panneau en desktop, sur le volet de résultats en mobile)
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    resultsRef.current?.scrollTo({ top: 0 });
  }, [activeFeature]);

  return(
      <aside className="sidebar" ref={panelRef} aria-label="Recherche et détails de la localisation">
        <div className="sidebar-search">
          <Autocomplete />
          <p className="search-hint">{HINT}</p>
        </div>

        <div className="sidebar-sheet">
          {/** Poignée du volet : visible en mobile uniquement */}
          <button type="button"
                  className="sheet-handle"
                  onClick={toggleSidebar}
                  aria-expanded={isSidebarOpen}
                  aria-label={isSidebarOpen ? "Masquer les résultats" : "Afficher les résultats"}>
            <LuChevronDown size={20} aria-hidden="true" />
          </button>

          <div className="sidebar-results" ref={resultsRef} aria-live="polite">
            {activeFeature &&
              <>
                <div className="result-topline">
                  <h2 className="result-label">Résultats de la recherche</h2>
                  <span className="result-count">{features.length} résultat{features.length > 1 ? "s" : ""}</span>
                </div>
                <FeatureDisplay key={`${activeFeature.attributes._type}-${activeFeature.attributes.id}`}
                                feature={activeFeature} />
                {otherFeatures.map((ft, index) => (
                  <FeatureCompact key={`${ft.attributes._type}-${ft.attributes.id}-${index}`}
                                  feature={ft}
                                  onSelect={handleFeature} />
                ))}
              </>
            }
            {!activeFeature && hasSearched &&
              <p className="empty-results">Aucun résultat pour cette recherche. Vérifiez l’orthographe ou essayez un autre terme.</p>
            }
          </div>
        </div>
      </aside>
  )
};


export default Panneau;
