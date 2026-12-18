import 'bootstrap/dist/css/bootstrap.min.css';
import { useState } from 'react';

import { Link, NavLink } from 'react-router-dom';

import Navbar from 'react-bootstrap/Navbar';
import Nav from 'react-bootstrap/Nav';
import Offcanvas from 'react-bootstrap/Offcanvas';

import {ROUTES, EXPAND_NAV} from '../routes/routes';


const LOGO = "Logo_localisation-gouv-nc-vecto.svg"



function Navigation() {


  const [showOffcanvas, setShowOffcanvas] = useState(false);

  const handleClose = () => setShowOffcanvas(false);
  const handleShow = () => setShowOffcanvas(true);

  return (
      <Navbar expand={EXPAND_NAV} className="site-header">
          <Navbar.Brand as={Link} to="/" className="brand" aria-label="localisation.gouv.nc, accueil">
            <img alt="localisation.gouv.nc" src={LOGO}/> 
          </Navbar.Brand>
          <Navbar.Toggle aria-controls={`offcanvasNavbar-expand-${EXPAND_NAV}`} onClick={handleShow}/>
          <Navbar.Offcanvas
              id={`offcanvasNavbar-expand-${EXPAND_NAV}`}
              aria-labelledby={`offcanvasNavbarLabel-expand-${EXPAND_NAV}`}
              placement="end"
              show={showOffcanvas}
              onHide={handleClose}
              className="site-offcanvas"
            >
              <Offcanvas.Header closeButton>
                <Offcanvas.Title id={`offcanvasNavbarLabel-expand-${EXPAND_NAV}`}>
                  Navigation
                </Offcanvas.Title>
              </Offcanvas.Header>
              <Offcanvas.Body>
                <Nav className="ms-auto topnav" aria-label="Navigation principale">
                  {ROUTES.map((route, index) => (
                    <Nav.Link 
                      key={index} 
                      as={NavLink} 
                      to={route.path}
                      onClick={handleClose}
                    >
                      {route.header}
                    </Nav.Link>
                  ))}
                </Nav>
              </Offcanvas.Body>
          </Navbar.Offcanvas>
      </Navbar>
  )
}

export default Navigation;
