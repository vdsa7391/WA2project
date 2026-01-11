import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Alert } from 'react-bootstrap';
import API from '../Api';

function SlideshowPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [recap, setRecap] = useState(null);
  const [pages, setPages] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSlideshow();
  }, [id]);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape') navigate('/');
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentIndex, pages]);

  const loadSlideshow = async () => {
    try {
      const [recapData, pagesData] = await Promise.all([
        API.getRecap(id),
        API.getRecapPages(id)
      ]);

      // Check if private recap belongs to current user
      if (recapData.visibility === 'private' && recapData.author_id !== user?.id) {
        setError('This recap is private');
        setLoading(false);
        return;
      }

      setRecap(recapData);
      
      // Parse text fields
      const parsedPages = pagesData.map(p => ({
        ...p,
        text_fields: JSON.parse(p.text_fields || '[]')
      }));
      setPages(parsedPages);
    } catch (err) {
      setError('Failed to load slideshow');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < pages.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleClose = () => {
    navigate(-1); // Go back to previous page
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh', backgroundColor: '#000' }}>
        <div className="spinner-border text-light" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="d-flex justify-content-center align-items-center flex-column" style={{ height: '100vh', backgroundColor: '#000', color: 'white' }}>
        <Alert variant="danger">{error}</Alert>
        <Button variant="light" onClick={handleClose}>Go Back</Button>
      </div>
    );
  }

  if (!recap || pages.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center flex-column" style={{ height: '100vh', backgroundColor: '#000', color: 'white' }}>
        <Alert variant="warning">No pages found</Alert>
        <Button variant="light" onClick={handleClose}>Go Back</Button>
      </div>
    );
  }

  const currentPage = pages[currentIndex];

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#000',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header */}
      <div 
        style={{
          padding: '20px',
          color: 'white',
          backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h4 className="mb-0">{recap.title}</h4>
          <small className="text-muted">by {recap.author_name}</small>
          {recap.original_author_name && recap.original_title && (
            <small className="text-muted ms-2">
              (Inspired by "{recap.original_title}" by {recap.original_author_name})
            </small>
          )}
        </div>
        <Button variant="outline-light" size="sm" onClick={handleClose}>
          Close ✕
        </Button>
      </div>

      {/* Slide Content */}
      <div 
        style={{
          flex: 1,
          backgroundImage: `url(${currentPage.url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '60px',
          textAlign: 'center'
        }}
      >
        {currentPage.text_fields.map((text, i) => (
          text && text.trim() && (
            <h1 
              key={i}
              style={{
                color: 'white',
                textShadow: '3px 3px 6px rgba(0,0,0,0.9)',
                marginBottom: '20px',
                fontSize: '3rem',
                fontWeight: 'bold'
              }}
            >
              {text}
            </h1>
          )
        ))}
      </div>

      {/* Navigation Footer */}
      <div 
        style={{
          padding: '20px',
          backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <Button 
          variant="outline-light" 
          onClick={handlePrevious}
          disabled={currentIndex === 0}
        >
          ← Previous
        </Button>
        
        <div style={{ color: 'white' }}>
          <strong>{currentIndex + 1}</strong> / {pages.length}
        </div>
        
        <Button 
          variant="outline-light" 
          onClick={handleNext}
          disabled={currentIndex === pages.length - 1}
        >
          Next →
        </Button>
      </div>

      {/* Keyboard Hint */}
      <div 
        style={{
          position: 'absolute',
          bottom: '80px',
          right: '20px',
          color: 'rgba(255,255,255,0.5)',
          fontSize: '12px'
        }}
      >
        Use ← → arrows to navigate
      </div>
    </div>
  );
}

export default SlideshowPage;