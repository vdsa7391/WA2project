import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import API from './Api.js';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import CreateRecapPage from './pages/CreateRecapPage';
import RecapEditorPage from './pages/RecapEditorPage';
import SlideshowPage from './pages/SlideshowPage';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const session = await API.getSession();
      setUser(session.user);
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (username, password) => {
    const data = await API.login(username, password);
    setUser(data.user);
  };

  const handleLogout = async () => {
    await API.logout();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<HomePage user={user} />} />
        <Route 
          path="/login" 
          element={user ? <Navigate to="/" /> : <LoginPage onLogin={handleLogin} />} 
        />
        <Route 
          path="/profile" 
          element={user ? <ProfilePage user={user} /> : <Navigate to="/login" />} 
        />
        <Route 
          path="/create" 
          element={user ? <CreateRecapPage user={user} /> : <Navigate to="/login" />} 
        />
        <Route 
          path="/edit/:id" 
          element={user ? <RecapEditorPage user={user} /> : <Navigate to="/login" />} 
        />
        <Route path="/recaps/:id" element={<SlideshowPage user={user} />} />
      </Routes>
    </>
  );
}

export default App;