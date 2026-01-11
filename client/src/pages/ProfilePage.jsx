import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Badge } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import API from '../Api';

function ProfilePage({ user }) {
  const [recaps, setRecaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadMyRecaps();
  }, []);

  const loadMyRecaps = async () => {
    try {
      const data = await API.getMyRecaps();
      setRecaps(data);
    } catch (err) {
      setError('Failed to load your recaps');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this recap?')) return;

    try {
      await API.deleteRecap(id);
      setRecaps(recaps.filter(r => r.id !== id));
    } catch (err) {
      setError('Failed to delete recap');
    }
  };

  if (loading) {
    return (
      <Container className="text-center mt-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>My Recaps</h2>
        <Button as={Link} to="/create" variant="primary">
          Create New Recap
        </Button>
      </div>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

      {recaps.length === 0 ? (
        <Alert variant="info">
          You haven't created any recaps yet. <Link to="/create">Create your first one!</Link>
        </Alert>
      ) : (
        <Row>
          {recaps.map((recap) => (
            <Col key={recap.id} md={6} lg={4} className="mb-4">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <Card.Title>{recap.title}</Card.Title>
                    <Badge bg={recap.visibility === 'public' ? 'success' : 'secondary'}>
                      {recap.visibility}
                    </Badge>
                  </div>
                  <Card.Subtitle className="mb-2 text-muted">
                    Theme: {recap.theme_name}
                  </Card.Subtitle>
                  <div className="d-flex gap-2 mt-3">
                    <Button 
                      as={Link} 
                      to={`/recaps/${recap.id}`} 
                      variant="primary" 
                      size="sm"
                    >
                      View
                    </Button>
                    <Button 
                      as={Link} 
                      to={`/edit/${recap.id}`} 
                      variant="outline-primary" 
                      size="sm"
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="outline-danger" 
                      size="sm"
                      onClick={() => handleDelete(recap.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
}

export default ProfilePage;