import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Feature, esriJSON } from '../types/api';



interface ResultContextProps {
  selection: esriJSON
  setSelection: (suggestion: esriJSON) => void;
  hasSearched: boolean;
  goTo: boolean;
  toggleGoTo: () => void;
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  selectedFeature: Feature | null;
  setSelectedFeature: (selected: Feature | null) => void;
  activeFeature: Feature | null;
  handleFeature: (feature: Feature) => void;

}

interface ResultProviderProps {
    children: ReactNode;
}

const ResultContext = createContext<ResultContextProps | null>(null);

export const ResultProvider: React.FC<ResultProviderProps> = ({ children }) => {
    
    const [selection, setSelectionState] = useState<esriJSON>({
      spatialReference: { wkid: 4326 },
      features: [],
    });
    const [hasSearched, setHasSearched] = useState<boolean>(false);
    const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);
    const [goTo, setGoTo] = useState<boolean>(false);

    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

    const setSelection = (newSelection: esriJSON) => {
      setSelectionState(newSelection);
      setHasSearched(true);
    };
    
    const toggleSidebar = () => {
      setIsSidebarOpen(!isSidebarOpen);
    };

    const toggleGoTo = () => {
      setGoTo(!goTo);
    };

    const handleFeature = (feature: Feature) => {
      setSelectedFeature(feature);
      setGoTo(!goTo);
    }

    // Résultat détaillé dans le panneau et étiqueté sur la carte :
    // la sélection explicite, à défaut le premier résultat de la recherche
    const activeFeature = (selectedFeature && selection.features.includes(selectedFeature)
      ? selectedFeature
      : selection.features[0]) ?? null;

    
    const contextValues = {
      selection,
      setSelection,
      hasSearched,
      goTo,
      toggleGoTo,
      isSidebarOpen,
      toggleSidebar,
      selectedFeature,
      setSelectedFeature,
      activeFeature,
      handleFeature
    };

  
    return (
      <ResultContext.Provider value={contextValues}>
        {children}
      </ResultContext.Provider>
    );

};



export const useResultContext = () => {
    const context = useContext(ResultContext);
    if (!context) {
      throw new Error("useResultContext doit être utilisé dans un ResultProvider");
    }
    return context;
};
