const BASE_URL = 'http://localhost:3001/api';

// ========== AUTH APIs ==========
async function login(username, password) {
  const response = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }
  return response.json();
}

async function logout() {
  const response = await fetch(`${BASE_URL}/logout`, {
    method: 'POST',
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Logout failed');
  return response.json();
}

async function getSession() {
  try {
    const response = await fetch(`${BASE_URL}/session`, {
      credentials: 'include'
    });
    if (!response.ok) {
      return null;
    }
    const data = await response.json();
    return data.user ? data : null;
  } catch (err) {
    // Network error or other issue
    return null;
  }
}

// ========== THEMES APIs ==========
async function getThemes() {
  const response = await fetch(`${BASE_URL}/themes`);
  if (!response.ok) throw new Error('Failed to fetch themes');
  return response.json();
}

// ========== TEMPLATES APIs ==========
async function getTemplatesByTheme(themeId) {
  const response = await fetch(`${BASE_URL}/templates/${themeId}`);
  if (!response.ok) throw new Error('Failed to fetch templates');
  return response.json();
}

async function getTemplatePages(templateId) {
  const response = await fetch(`${BASE_URL}/templates/${templateId}/pages`);
  if (!response.ok) throw new Error('Failed to fetch template pages');
  return response.json();
}

// ========== IMAGES APIs ==========
async function getImagesByTheme(themeId) {
  const response = await fetch(`${BASE_URL}/images/${themeId}`);
  if (!response.ok) throw new Error('Failed to fetch images');
  return response.json();
}

// ========== RECAPS APIs ==========
async function getPublicRecaps() {
  const response = await fetch(`${BASE_URL}/recaps/public`);
  if (!response.ok) throw new Error('Failed to fetch public recaps');
  return response.json();
}

async function getMyRecaps() {
  const response = await fetch(`${BASE_URL}/recaps/my`, {
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Failed to fetch recaps');
  return response.json();
}

async function getRecap(id) {
  const response = await fetch(`${BASE_URL}/recaps/${id}`, {
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Failed to fetch recap');
  return response.json();
}

async function getRecapPages(id) {
  const response = await fetch(`${BASE_URL}/recaps/${id}/pages`, {
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Failed to fetch recap pages');
  return response.json();
}

async function createRecap(recapData) {
  const response = await fetch(`${BASE_URL}/recaps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(recapData)
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create recap');
  }
  return response.json();
}

async function updateRecap(id, recapData) {
  const response = await fetch(`${BASE_URL}/recaps/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(recapData)
  });
  if (!response.ok) throw new Error('Failed to update recap');
  return response.json();
}

async function deleteRecap(id) {
  const response = await fetch(`${BASE_URL}/recaps/${id}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Failed to delete recap');
  return response.json();
}

// ========== PAGES APIs ==========
async function createPage(pageData) {
  const response = await fetch(`${BASE_URL}/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(pageData)
  });
  if (!response.ok) throw new Error('Failed to create page');
  return response.json();
}

async function updatePage(id, pageData) {
  const response = await fetch(`${BASE_URL}/pages/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(pageData)
  });
  if (!response.ok) throw new Error('Failed to update page');
  return response.json();
}

async function deletePage(id) {
  const response = await fetch(`${BASE_URL}/pages/${id}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Failed to delete page');
  return response.json();
}

const API = {
  login,
  logout,
  getSession,
  getThemes,
  getTemplatesByTheme,
  getTemplatePages,
  getImagesByTheme,
  getPublicRecaps,
  getMyRecaps,
  getRecap,
  getRecapPages,
  createRecap,
  updateRecap,
  deleteRecap,
  createPage,
  updatePage,
  deletePage
};

export default API;