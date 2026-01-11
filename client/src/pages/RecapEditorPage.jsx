import { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Card, Alert, Modal } from 'react-bootstrap';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import API from '../Api';

function RecapEditorPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNewRecap = searchParams.get('new') === 'true';

  const [recap, setRecap] = useState(null);
  const [pages, setPages] = useState([]);
  const [images, setImages] = useState([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageToChange, setImageToChange] = useState(null);

  useEffect(() => {
    loadRecap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadRecap = async () => {
    try {
      const [recapData, pagesData] = await Promise.all([
        API.getRecap(id),
        API.getRecapPages(id)
      ]);

      if (recapData.author_id !== user.id) {
        setError('You do not have permission to edit this recap');
        setLoading(false);
        return;
      }

      setRecap(recapData);
      setTitle(recapData.title);
      setVisibility(recapData.visibility);
      
      // Parse text_fields from JSON strings
      const parsedPages = pagesData.map(p => ({
        ...p,
        text_fields: JSON.parse(p.text_fields || '[]')
      }));
      setPages(parsedPages);

      // Load images for this theme
      const imagesData = await API.getImagesByTheme(recapData.theme_id);
      setImages(imagesData);
    } catch (err) {
      setError('Failed to load recap');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    // Validate: at least 3 pages
    if (pages.length < 3) {
      setError('Recap must have at least 3 pages');
      return;
    }

    // Validate: at least one text field filled across entire recap
    const hasText = pages.some(page => 
      page.text_fields.some(field => field && field.trim() !== '')
    );
    if (!hasText) {
      setError('At least one text field must be filled across the entire recap');
      return;
    }

    setSaving(true);
    setError('');

    try {
      // Update recap details
      await API.updateRecap(id, { title, visibility });

      // Update all pages (including image_id and text_fields)
      for (const page of pages) {
        await API.updatePage(page.id, {
          text_fields: page.text_fields,
          image_id: page.image_id
        });
      }

      alert('Recap saved successfully!');
      navigate('/profile');
    } catch (err) {
      setError('Failed to save recap');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    // If it's a new recap (just created), delete it
    if (isNewRecap) {
      if (!window.confirm('Are you sure you want to cancel? This recap will be deleted.')) {
        return;
      }

      try {
        await API.deleteRecap(id);
        navigate('/profile');
      } catch (err) {
        setError('Failed to delete recap');
      }
    } else {
      // If it's an existing recap being edited, just go back without deleting
      navigate('/profile');
    }
  };

  const handleTextChange = (fieldIndex, value) => {
    const newPages = [...pages];
    newPages[currentPageIndex].text_fields[fieldIndex] = value;
    setPages(newPages);
  };

  const handleAddPage = async () => {
    try {
      // Use first image with 1 text field as default
      const defaultImage = images.find(img => img.text_field_count === 1);
      if (!defaultImage) {
        setError('No images available');
        return;
      }

      const newPage = await API.createPage({
        recap_id: id,
        image_id: defaultImage.id,
        page_order: pages.length + 1,
        text_fields: Array(defaultImage.text_field_count).fill('')
      });

      const parsedPage = {
        ...newPage,
        url: defaultImage.url,
        text_field_count: defaultImage.text_field_count,
        text_fields: Array(defaultImage.text_field_count).fill('')
      };

      setPages([...pages, parsedPage]);
      setCurrentPageIndex(pages.length);
    } catch (err) {
      setError('Failed to add page');
    }
  };

  const handleDeletePage = async () => {
    if (pages.length <= 3) {
      setError('Cannot delete - recap must have at least 3 pages');
      return;
    }

    if (!window.confirm('Delete this page?')) return;

    try {
      await API.deletePage(pages[currentPageIndex].id);
      const newPages = pages.filter((_, i) => i !== currentPageIndex);
      setPages(newPages);
      setCurrentPageIndex(Math.max(0, currentPageIndex - 1));
    } catch (err) {
      setError('Failed to delete page');
    }
  };

  const handleChangeImage = (newImageId) => {
    const newImage = images.find(img => img.id === newImageId);
    if (!newImage) return;

    const newPages = [...pages];
    const currentPage = newPages[currentPageIndex];
    
    currentPage.image_id = newImageId;
    currentPage.url = newImage.url;
    currentPage.text_field_count = newImage.text_field_count;
    
    // Resize text_fields array to match new image
    const oldFields = currentPage.text_fields;
    currentPage.text_fields = Array(newImage.text_field_count).fill('');
    
    // Keep existing text where possible
    for (let i = 0; i < Math.min(oldFields.length, newImage.text_field_count); i++) {
      currentPage.text_fields[i] = oldFields[i];
    }

    setPages(newPages);
    setShowImageModal(false);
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

  if (!recap) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">Recap not found or access denied</Alert>
      </Container>
    );
  }

  const currentPage = pages[currentPageIndex];

  return (
    <Container fluid className="mt-4 px-5" style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <h2 className="mb-4">Edit Recap</h2>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

      {/* Recap Settings */}
      <Card className="mb-4">
        <Card.Header className="bg-primary text-white">
          <h5 className="mb-0">Recap Settings</h5>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={3}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Title</strong></Form.Label>
                <Form.Control
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter recap title"
                />
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Visibility</strong></Form.Label>
                <Form.Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="private">🔒 Private</option>
                  <option value="public">🌐 Public</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Theme</strong></Form.Label>
                <Form.Control type="text" value={recap?.theme_name || ''} disabled />
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group className="mb-3">
                <Form.Label><strong>Total Pages</strong></Form.Label>
                <Form.Control type="text" value={`${pages.length} pages`} disabled />
              </Form.Group>
            </Col>
            <Col md={3} className="d-flex align-items-end">
              <Form.Group className="mb-3 w-100">
                <Form.Label className="invisible">Actions</Form.Label>
                <div className="d-flex gap-2">
                  <Button variant="success" onClick={handleSave} disabled={saving} className="w-100">
                    {saving ? 'Saving...' : '💾 Save'}
                  </Button>
                  <Button variant="outline-secondary" onClick={handleCancel} className="w-100">
                    ✕ Cancel
                  </Button>
                </div>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Page Navigation */}
      <Card className="mb-4">
        <Card.Header className="bg-secondary text-white">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Page Editor - Page {currentPageIndex + 1} of {pages.length}</h5>
            <div className="d-flex gap-2">
              <Button
                size="sm"
                variant="light"
                disabled={currentPageIndex === 0}
                onClick={() => setCurrentPageIndex(currentPageIndex - 1)}
              >
                ← Previous
              </Button>
              <Button
                size="sm"
                variant="light"
                disabled={currentPageIndex === pages.length - 1}
                onClick={() => setCurrentPageIndex(currentPageIndex + 1)}
              >
                Next →
              </Button>
            </div>
          </div>
        </Card.Header>
      </Card>

      {/* Current Page Editor */}
      {currentPage && (
        <Row>
          <Col lg={5}>
            <Card className="mb-3">
              <Card.Header className="bg-success text-white">
                <strong>🖼️ Page Preview</strong>
              </Card.Header>
              <Card.Body>
                <div 
                  style={{
                    backgroundImage: `url(${currentPage.url})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    height: '450px',
                    borderRadius: '8px',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: '20px',
                    color: 'white',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
                    border: '3px solid #198754'
                  }}
                >
                  {currentPage.text_fields.map((text, i) => (
                    text && text.trim() && (
                      <h3 key={i} className="mb-2">{text}</h3>
                    )
                  ))}
                </div>
                <Button 
                  variant="outline-success" 
                  className="mt-3 w-100"
                  onClick={() => setShowImageModal(true)}
                >
                  🎨 Change Background Image
                </Button>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={7}>
            <Card className="mb-3">
              <Card.Header className="bg-info text-white">
                <strong>📝 Edit Text Fields</strong> ({currentPage.text_field_count} field{currentPage.text_field_count > 1 ? 's' : ''} available)
              </Card.Header>
              <Card.Body>
                <Row>
                  {currentPage.text_fields.map((text, i) => (
                    <Col md={6} key={i}>
                      <Form.Group className="mb-3">
                        <Form.Label><strong>Text Field {i + 1}</strong></Form.Label>
                        <Form.Control
                          type="text"
                          value={text}
                          onChange={(e) => handleTextChange(i, e.target.value)}
                          placeholder={`Enter text ${i + 1} (optional)`}
                        />
                      </Form.Group>
                    </Col>
                  ))}
                </Row>
                <Alert variant="info" className="mb-0">
                  <small>💡 <strong>Tip:</strong> Text fields are optional, but at least one must be filled across your entire recap.</small>
                </Alert>
              </Card.Body>
            </Card>

            <Card>
              <Card.Header className="bg-warning">
                <strong>⚙️ Page Management</strong>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={6}>
                    <div className="d-grid">
                      <Button variant="primary" size="lg" onClick={handleAddPage}>
                        ➕ Add New Page
                      </Button>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="d-grid">
                      <Button 
                        variant="danger" 
                        size="lg"
                        onClick={handleDeletePage}
                        disabled={pages.length <= 3}
                      >
                        🗑️ Delete This Page
                      </Button>
                    </div>
                  </Col>
                </Row>
                {pages.length <= 3 && (
                  <Alert variant="warning" className="mt-3 mb-0">
                    <small>⚠️ <strong>Note:</strong> Minimum 3 pages required. You cannot delete more pages.</small>
                  </Alert>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Image Selection Modal */}
      <Modal show={showImageModal} onHide={() => setShowImageModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Choose Background Image</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            {images.map(img => (
              <Col key={img.id} md={4} className="mb-3">
                <Card 
                  className="h-100 cursor-pointer"
                  onClick={() => handleChangeImage(img.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <div 
                    style={{
                      backgroundImage: `url(${img.url})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      height: '150px'
                    }}
                  />
                  <Card.Body>
                    <small>{img.text_field_count} text field{img.text_field_count > 1 ? 's' : ''}</small>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Modal.Body>
      </Modal>
    </Container>
  );
}

export default RecapEditorPage;