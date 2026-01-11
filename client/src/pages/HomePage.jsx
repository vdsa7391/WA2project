import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import API from '../Api';

function HomePage({ user }) {
  const [recaps, setRecaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadPublicRecaps();
  }, []);

  const loadPublicRecaps = async () => {
    try {
      const data = await API.getPublicRecaps();
      setRecaps(data);
    } catch (err) {
      setError('Failed to load public recaps');
    } finally {
      setLoading(false);
    }
  };

  const handleUseAsTemplate = async (sourceRecapId) => {
    try {
      // Get source recap details
      const sourceRecap = await API.getRecap(sourceRecapId);
      const sourcePages = await API.getRecapPages(sourceRecapId);

      // Create new recap (theme must stay the same!)
      const recap = await API.createRecap({
        title: `Inspired by ${sourceRecap.title}`,
        theme_id: sourceRecap.theme_id,
        visibility: 'private',
        original_recap_id: sourceRecapId
      });

      // Copy pages from source
      for (let i = 0; i < sourcePages.length; i++) {
        const page = sourcePages[i];
        await API.createPage({
          recap_id: recap.id,
          image_id: page.image_id,
          page_order: page.page_order,
          text_fields: JSON.parse(page.text_fields || '[]')
        });
      }

      // Navigate directly to editor with "new" flag
      navigate(`/edit/${recap.id}?new=true`);
    } catch (err) {
      setError('Failed to create recap from public recap');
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
    <Container fluid className="mt-4 px-4">
      <div className="text-center mb-5">
        <h1 className="display-4">📅 Yearly Recap</h1>
        <p className="lead">Explore amazing year-in-review stories from our community</p>
        {user && (
          <Link to="/create">
            <Button variant="primary" size="lg">Create Your Recap</Button>
          </Link>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <h2 className="mb-4">Public Recaps</h2>
      
      {recaps.length === 0 ? (
        <Alert variant="info">No public recaps yet. Be the first to create one!</Alert>
      ) : (
        <Row>
          {recaps.map((recap) => (
            <Col key={recap.id} md={6} lg={4} className="mb-4">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Card.Title>{recap.title}</Card.Title>
                  <Card.Subtitle className="mb-2 text-muted">
                    by {recap.author_name}
                  </Card.Subtitle>
                  <div className="mb-2">
                    <span className="badge bg-primary">{recap.theme_name}</span>
                  </div>
                  {recap.original_author_name && (
                    <Card.Text className="text-muted small">
                      Inspired by {recap.original_author_name}'s recap
                    </Card.Text>
                  )}
                  <div className="d-flex gap-2">
                    <Button 
                      as={Link} 
                      to={`/recaps/${recap.id}`} 
                      variant="primary" 
                      size="sm"
                    >
                      View Slideshow
                    </Button>
                    {user && (
                      <Button 
                        variant="outline-secondary" 
                        size="sm"
                        onClick={() => handleUseAsTemplate(recap.id)}
                      >
                        Use as Template
                      </Button>
                    )}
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

export default HomePage;