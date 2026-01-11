import { useState, useEffect } from 'react';
import { Container, Tabs, Tab, Row, Col, Card, Button, Form, Alert } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../Api';

function CreateRecapPage({ user }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState(searchParams.get('from') ? 'public' : 'template');
  const [themes, setThemes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [publicRecaps, setPublicRecaps] = useState([]);
  const [myPublicRecaps, setMyPublicRecaps] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [themesData, publicRecapsData] = await Promise.all([
        API.getThemes(),
        API.getPublicRecaps()
      ]);
      setThemes(themesData);
      
      // Separate user's own public recaps from others
      const myRecaps = publicRecapsData.filter(r => r.author_id === user.id);
      const othersRecaps = publicRecapsData.filter(r => r.author_id !== user.id);
      
      setMyPublicRecaps(myRecaps);
      setPublicRecaps(othersRecaps);
      
      if (themesData.length > 0) {
        setSelectedTheme(themesData[0].id);
        loadTemplates(themesData[0].id);
      }
    } catch (err) {
      setError('Failed to load data');
      setLoading(false);
    }
  };

  const loadTemplates = async (themeId) => {
    try {
      const data = await API.getTemplatesByTheme(themeId);
      setTemplates(data);
    } catch (err) {
      setError('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleThemeChange = (themeId) => {
    setSelectedTheme(themeId);
    setLoading(true);
    loadTemplates(themeId);
  };

  const handleCreateFromTemplate = async (templateId) => {
    try {
      // Get template pages
      const pages = await API.getTemplatePages(templateId);
      
      // Create the recap
      const recap = await API.createRecap({
        title: 'My New Recap',
        theme_id: selectedTheme,
        visibility: 'private'
      });

      // Create pages from template
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        await API.createPage({
          recap_id: recap.id,
          image_id: page.image_id,
          page_order: page.page_order,
          text_fields: JSON.parse(page.placeholder_text || '[]')
        });
      }

      navigate(`/edit/${recap.id}?new=true`);
    } catch (err) {
      setError('Failed to create recap from template');
    }
  };

  const handleCreateFromPublicRecap = async (sourceRecapId) => {
    try {
      // Get source recap details
      const sourceRecap = await API.getRecap(sourceRecapId);
      const sourcePages = await API.getRecapPages(sourceRecapId);

      // Create new recap (theme must stay the same, include original_title)
      const recap = await API.createRecap({
        title: `Inspired by ${sourceRecap.title}`,
        theme_id: sourceRecap.theme_id,
        visibility: 'private',
        original_recap_id: sourceRecapId,
        original_title: sourceRecap.title  // Add this!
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
      <h2 className="mb-4">Create New Recap</h2>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-4">
        <Tab eventKey="template" title="Start from Template">
          <div className="mb-4">
            <Form.Label>Choose a Theme:</Form.Label>
            <div className="d-flex gap-2 mb-4">
              {themes.map(theme => (
                <Button
                  key={theme.id}
                  variant={selectedTheme === theme.id ? 'primary' : 'outline-primary'}
                  onClick={() => handleThemeChange(theme.id)}
                >
                  {theme.name}
                </Button>
              ))}
            </div>
          </div>

          <h5 className="mb-3">Select a Template:</h5>
          {templates.length === 0 ? (
            <Alert variant="info">No templates available for this theme</Alert>
          ) : (
            <Row>
              {templates.map(template => (
                <Col key={template.id} md={6} className="mb-3">
                  <Card>
                    <Card.Body>
                      <Card.Title>{template.name}</Card.Title>
                      <Card.Subtitle className="mb-2 text-muted">
                        Theme: {template.theme_name}
                      </Card.Subtitle>
                      <Button 
                        variant="primary"
                        onClick={() => handleCreateFromTemplate(template.id)}
                      >
                        Use This Template
                      </Button>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Tab>

        <Tab eventKey="public" title="Start from Public Recap">
          {myPublicRecaps.length > 0 && (
            <>
              <h5 className="mb-3">📌 Your Own Public Recaps:</h5>
              <Row className="mb-4">
                {myPublicRecaps.map(recap => (
                  <Col key={recap.id} md={6} lg={4} className="mb-3">
                    <Card className="border-primary">
                      <Card.Body>
                        <Card.Title>{recap.title}</Card.Title>
                        <Card.Subtitle className="mb-2 text-muted">
                          by You
                        </Card.Subtitle>
                        <div className="mb-2">
                          <span className="badge bg-primary">{recap.theme_name}</span>
                        </div>
                        <div className="d-flex gap-2">
                          <Button 
                            variant="primary"
                            size="sm"
                            onClick={() => handleCreateFromPublicRecap(recap.id)}
                          >
                            Use as Base
                          </Button>
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => navigate(`/recaps/${recap.id}`)}
                          >
                            Preview
                          </Button>

                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            </>
          )}

          <h5 className="mb-3">🌐 Other Users' Public Recaps:</h5>
          {publicRecaps.length === 0 ? (
            <Alert variant="info">No public recaps from other users yet</Alert>
          ) : (
            <Row>
              {publicRecaps.map(recap => (
                <Col key={recap.id} md={6} lg={4} className="mb-3">
                  <Card>
                    <Card.Body>
                      <Card.Title>{recap.title}</Card.Title>
                      <Card.Subtitle className="mb-2 text-muted">
                        by {recap.author_name}
                      </Card.Subtitle>
                      <div className="mb-2">
                        <span className="badge bg-primary">{recap.theme_name}</span>
                      </div>
                      <div className="d-flex gap-2">
                        <Button 
                          variant="primary"
                          size="sm"
                          onClick={() => handleCreateFromPublicRecap(recap.id)}
                        >
                          Use as Base
                        </Button>
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          onClick={() => navigate(`/recaps/${recap.id}`)}
                        >
                          Preview
                        </Button>

                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Tab>
      </Tabs>
    </Container>
  );
}

export default CreateRecapPage;