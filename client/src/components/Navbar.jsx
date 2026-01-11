import { Link, useLocation } from 'react-router-dom';
import { Navbar as BSNavbar, Nav, Container, Button } from 'react-bootstrap';

function Navbar({ user, onLogout }) {
  const location = useLocation();

  return (
    <BSNavbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <BSNavbar.Brand as={Link} to="/">📅 Yearly Recap</BSNavbar.Brand>
        <BSNavbar.Toggle aria-controls="basic-navbar-nav" />
        <BSNavbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto">
            <Nav.Link as={Link} to="/" active={location.pathname === '/'}>
              Home
            </Nav.Link>
            {user ? (
              <>
                <Nav.Link as={Link} to="/profile" active={location.pathname === '/profile'}>
                  My Recaps
                </Nav.Link>
                <Button variant="outline-light" size="sm" className="ms-2" onClick={onLogout}>
                  Logout ({user.username})
                </Button>
              </>
            ) : (
              <Nav.Link as={Link} to="/login" active={location.pathname === '/login'}>
                Login
              </Nav.Link>
            )}
          </Nav>
        </BSNavbar.Collapse>
      </Container>
    </BSNavbar>
  );
}

export default Navbar;