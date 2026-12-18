import 'bootstrap/dist/css/bootstrap.min.css';

import { Route, Routes } from 'react-router-dom';


import {HOME_ROOT, ROUTES } from './routes/routes';
import Navigation from './components/Navigation';



function App() {

  const ALL_ROUTES = HOME_ROOT.concat(ROUTES);


  return (
   <div className="app">
      <Navigation></Navigation>
      <div className="conteneur">
        <Routes>
          {ALL_ROUTES.map((route, index) => (
            <Route key={index} path={route.path} element={route.element} />
          ))}
        </Routes>
      </div>
    </div>
  )
}

export default App
