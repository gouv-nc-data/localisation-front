import Panneau from "../components/Panneau";
import Carte from "../components/Carte";
import { ResultProvider, useResultContext } from "../contexts/ResultContext";


const Workspace: React.FC = () => {

    const { isSidebarOpen, hasSearched } = useResultContext();

    return(
        <div className={`workspace ${isSidebarOpen ? "" : "panel-collapsed"} ${hasSearched ? "" : "is-empty"}`}>
            <Panneau></Panneau>
            <Carte></Carte>
        </div>
    )
};


const Home: React.FC = () => {


    return(
        <ResultProvider>
            <Workspace></Workspace>
        </ResultProvider>
    )
};

export default Home;
