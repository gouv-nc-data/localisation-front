import React, { useCallback, useMemo, useState, useRef } from 'react';
// @ts-ignore
import {ApiNcLocalisation, INDEXES, AUTOCOMPLETE_INDEXES} from '../api'
import type { GeoJsonFeatureCollection, Completion } from '../types/api';
import { AsyncTypeahead, Menu, MenuItem } from 'react-bootstrap-typeahead';
import { useResultContext } from '../contexts/ResultContext';
import { geoJsonToEsriJson, KIND_LABELS } from '../utils/utils';
import type { FeatureKind } from '../utils/utils';

import { LuLayers, LuMapPin, LuSearch, LuX } from "react-icons/lu";



// Ordre d'affichage des suggestions : adresses, points d'intérêt, puis cadastre
const _kinds: Record<string, FeatureKind> = {
  "StreetAddress": "address",
  "PositionOfInterest": "poi",
  "Cadastre": "cadastre"
};

const _order: FeatureKind[] = ["address", "poi", "cadastre"];

const _icons: Record<FeatureKind, React.ReactNode> = {
  "address": <LuMapPin size={18} aria-hidden="true" />,
  "poi": <LuMapPin size={18} aria-hidden="true" />,
  "cadastre": <LuLayers size={18} aria-hidden="true" />
};

const kindOf = (completion: Completion): FeatureKind => _kinds[completion.country];

/** « Rue Boutmy, 98800 Nouméa » → titre « Rue Boutmy », détail « 98800 Nouméa » */
const splitFulltext = (fulltext: string) => {
  const cut = fulltext.lastIndexOf(", ");
  return cut === -1
    ? { title: fulltext, detail: "" }
    : { title: fulltext.slice(0, cut), detail: fulltext.slice(cut + 2) };
};


const processOptions = (rawOptions: Completion[]) => {
  if( rawOptions === undefined){
    return []
  }

  return rawOptions
    .filter(option => kindOf(option) !== undefined)
    .sort((a, b) =>
      _order.indexOf(kindOf(a)) - _order.indexOf(kindOf(b)) || a.fulltext.localeCompare(b.fulltext)
    );
};



const Autocomplete: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [options, setOptions] = useState<Completion[]>([]);
  const [query, setQuery] = useState("");
  const { setSelection, isSidebarOpen, toggleSidebar, setSelectedFeature } = useResultContext();
  const typeHeadRef = useRef<any>(null);

  const [select, setSelect] = useState<any[]>([]);

  const api = useMemo(() => new ApiNcLocalisation({}), []);

  const search = (fulltext: string, index: string) => {
    if(!fulltext) return;

    // Lancement de la recherche sur le endpoint SEARCH, limitée à l'index choisi
    api.setIndexes([index]);
    const request: Promise<GeoJsonFeatureCollection> = api.search(fulltext);
    // Réinitialisation des indices
    api.setIndexes(INDEXES);

    request.then((res: GeoJsonFeatureCollection) => {
        setSelection(geoJsonToEsriJson(res));
    }).catch((err: any) => {
      console.error("Erreur lors de la recherche:", err);
    });

    //Toggle du panneau au besoin
    if(!isSidebarOpen) toggleSidebar(); 

    setSelect([]);
      

  };

  // Référence stable : AsyncTypeahead annule sa recherche différée si `onSearch` change entre deux rendus
  const handleSearch = useCallback((text: string) => {
    setIsLoading(true);
    api.complete(text).then((completion: Completion[]) => {
        setOptions(processOptions(completion));
        setIsLoading(false);
    }).catch((err: any) => {
        console.error("Erreur lors de l'autocomplétion:", err);
        setIsLoading(false);
    });
  }, [api]);


  const handleChange = (selectedOptions: any) => {

    setSelect(selectedOptions);


    if(selectedOptions.length == 0) return;
    // Si un élément est sélectionné, on lance la recherche

    // Réinitialisation du selected feature à null
    setSelectedFeature(null);

    const selectedOption = selectedOptions[0];
    const fulltext = selectedOption.fulltext;
    const index = AUTOCOMPLETE_INDEXES[selectedOption.country];
    


    search(fulltext, index);
      
  };

  const handleEnter = (e:any) => {

    // Vérifie si la touche pressée est "Entrée"
    if (e.key !== "Enter") return;
    e.preventDefault();

    // Si aucun élément n'est sélectionné, prends le premier de la liste
    if (select.length !== 0 || options.length == 0) return;

    // Reinitialisation du selected feature à null
    setSelectedFeature(null);
  
    const firstOption = options[0];
    setSelect([firstOption])
    const fulltext = firstOption.fulltext;
    const index =  AUTOCOMPLETE_INDEXES[firstOption.country];
    typeHeadRef.current.state.selected = [firstOption];
    typeHeadRef.current.hideMenu();

    

    search(fulltext, index);
  };

  const handleClear = () => {
    typeHeadRef.current?.clear();
    typeHeadRef.current?.focus();
  };

  const props: any = {};
  props.renderMenu = (results: Completion[], menuProps: any) => {

    const items: React.ReactNode[] = [];

    if (results.length > 0) {
      items.push(
        <div key="label" className="suggestion-label">
          {results.length} résultat{results.length > 1 ? "s" : ""}
        </div>
      );
    }

    results.forEach((completion, position) => {
      const kind = kindOf(completion);
      const { title, detail } = splitFulltext(completion.fulltext);

      items.push(
        <MenuItem key={position} option={completion} position={position}>
          <span className="suggestion-icon">{_icons[kind]}</span>
          <span className="suggestion-text">
            <b>{title}</b>
            {detail && <small>{detail}</small>}
          </span>
          <span className="preview-pill">{KIND_LABELS[kind]}</span>
        </MenuItem>
      );
    });

    return (
      <Menu emptyLabel={menuProps.emptyLabel}
            id={menuProps.id}
            innerRef={menuProps.innerRef}
            maxHeight={menuProps.maxHeight}
            style={menuProps.style}>
        {items}
      </Menu>
    );
  };


  const filterBy = () => true;

  return (
    <div className="searchbox-wrap">
      <LuSearch className="searchbox-icon" size={23} aria-hidden="true" />
      <AsyncTypeahead
        ref={typeHeadRef}
        className="autocompletion"
        filterBy={filterBy}
        id="async-example"
        isLoading={isLoading}
        labelKey="fulltext"
        maxHeight="280px"
        minLength={3}
        onSearch={handleSearch}
        onChange={handleChange}
        onInputChange={setQuery}
        onKeyDown={handleEnter}
        options={options}
        placeholder="Adresse, lieu, NIC, commune…"
        promptText="Recherche en cours..."
        searchText="Recherche en cours..."
        emptyLabel="Aucun résultat trouvé"
        inputProps={{ "aria-label": "Rechercher une adresse, un lieu ou une parcelle" }}
        {...props}
      />
      {query &&
        <button type="button"
                className="searchbox-clear"
                onClick={handleClear}
                title="Effacer la recherche"
                aria-label="Effacer la recherche">
          <LuX size={16} aria-hidden="true" />
        </button>
      }
    </div>
  );

};

export default Autocomplete;
