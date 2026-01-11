import express from 'express';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcrypt';
import db, { initializeDatabase } from './db-init.mjs';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors({
  origin: 'http://localhost:5173', // Vite default port
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: 'your-secret-key-change-this',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // Set to true if using HTTPS
}));
app.use(passport.initialize());
app.use(passport.session());

// Passport configuration
passport.use(new LocalStrategy(
  (username, password, done) => {
    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
      if (err) return done(err);
      if (!user) return done(null, false, { message: 'Invalid credentials' });
      
      const match = await bcrypt.compare(password, user.password);
      if (!match) return done(null, false, { message: 'Invalid credentials' });
      
      return done(null, user);
    });
  }
));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  db.get('SELECT id, username FROM users WHERE id = ?', [id], (err, user) => {
    done(err, user);
  });
});

// Auth middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ error: 'Not authenticated' });
};

// ========== AUTHENTICATION APIs ==========

// POST /api/login
app.post('/api/login', passport.authenticate('local'), (req, res) => {
  res.json({ user: req.user });
});

// POST /api/logout
app.post('/api/logout', (req, res) => {
  req.logout((err) => {
    if (err) return res.status(500).json({ error: 'Logout failed' });
    res.json({ message: 'Logged out successfully' });
  });
});

// GET /api/session
app.get('/api/session', (req, res) => {
  if (req.isAuthenticated()) {
    res.json({ user: req.user });
  } else {
    // Return 200 with null user instead of 401 to avoid console errors
    res.json({ user: null });
  }
});

// ========== THEMES APIs ==========

// GET /api/themes
app.get('/api/themes', (req, res) => {
  db.all('SELECT * FROM themes', (err, themes) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(themes);
  });
});

// ========== TEMPLATES APIs ==========

// GET /api/templates/:themeId
app.get('/api/templates/:themeId', (req, res) => {
  const { themeId } = req.params;
  
  db.all(`
    SELECT t.*, th.name as theme_name 
    FROM templates t 
    JOIN themes th ON t.theme_id = th.id 
    WHERE t.theme_id = ?
  `, [themeId], (err, templates) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(templates);
  });
});

// GET /api/templates/:id/pages
app.get('/api/templates/:id/pages', (req, res) => {
  const { id } = req.params;
  
  db.all(`
    SELECT tp.*, i.url, i.text_field_count 
    FROM template_pages tp 
    JOIN images i ON tp.image_id = i.id 
    WHERE tp.template_id = ? 
    ORDER BY tp.page_order
  `, [id], (err, pages) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(pages);
  });
});

// ========== IMAGES APIs ==========

// GET /api/images/:themeId
app.get('/api/images/:themeId', (req, res) => {
  const { themeId } = req.params;
  
  db.all('SELECT * FROM images WHERE theme_id = ?', [themeId], (err, images) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(images);
  });
});

// ========== RECAPS APIs ==========

// GET /api/recaps/public
app.get('/api/recaps/public', (req, res) => {
  db.all(`
    SELECT r.*, u.username as author_name, th.name as theme_name 
    FROM recaps r 
    JOIN users u ON r.author_id = u.id 
    JOIN themes th ON r.theme_id = th.id 
    WHERE r.visibility = 'public' 
    ORDER BY r.created_at DESC
  `, (err, recaps) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(recaps);
  });
});

// GET /api/recaps/my
app.get('/api/recaps/my', isAuthenticated, (req, res) => {
  db.all(`
    SELECT r.*, th.name as theme_name 
    FROM recaps r 
    JOIN themes th ON r.theme_id = th.id 
    WHERE r.author_id = ? 
    ORDER BY r.created_at DESC
  `, [req.user.id], (err, recaps) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(recaps);
  });
});

// GET /api/recaps/:id
app.get('/api/recaps/:id', (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id;
  
  db.get(`
    SELECT r.*, u.username as author_name, th.name as theme_name,
           ou.username as original_author_name, r.original_title
    FROM recaps r 
    JOIN users u ON r.author_id = u.id 
    JOIN themes th ON r.theme_id = th.id 
    LEFT JOIN users ou ON r.original_author_id = ou.id
    WHERE r.id = ?
  `, [id], (err, recap) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!recap) return res.status(404).json({ error: 'Recap not found' });
    
    // Check authorization for private recaps
    if (recap.visibility === 'private' && recap.author_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(recap);
  });
});

// GET /api/recaps/:id/pages
app.get('/api/recaps/:id/pages', (req, res) => {
  const { id } = req.params;
  
  db.all(`
    SELECT p.*, i.url, i.text_field_count 
    FROM pages p 
    JOIN images i ON p.image_id = i.id 
    WHERE p.recap_id = ? 
    ORDER BY p.page_order
  `, [id], (err, pages) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(pages);
  });
});

// POST /api/recaps
app.post('/api/recaps', isAuthenticated, (req, res) => {
  const { title, theme_id, visibility, original_recap_id, original_title } = req.body;
  
  // Validation
  if (!title || !theme_id || !visibility) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Validate title length
  if (title.trim().length === 0 || title.length > 200) {
    return res.status(400).json({ error: 'Title must be between 1 and 200 characters' });
  }
  
  if (!['public', 'private'].includes(visibility)) {
    return res.status(400).json({ error: 'Invalid visibility value' });
  }

  // Verify theme exists
  db.get('SELECT id FROM themes WHERE id = ?', [theme_id], (err, theme) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!theme) return res.status(400).json({ error: 'Invalid theme ID' });

    let original_author_id = null;
    let final_original_title = original_title || null;
    
    if (original_recap_id) {
      // Verify original recap exists and is public
      db.get('SELECT author_id, title, theme_id, visibility FROM recaps WHERE id = ?', [original_recap_id], (err, orig) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!orig) return res.status(400).json({ error: 'Original recap not found' });
        
        // Can only derive from public recaps
        if (orig.visibility !== 'public') {
          return res.status(400).json({ error: 'Cannot derive from private recap' });
        }

        // Theme must match when deriving
        if (orig.theme_id !== theme_id) {
          return res.status(400).json({ error: 'Theme must match original recap' });
        }

        original_author_id = orig.author_id;
        if (!final_original_title) {
          final_original_title = orig.title;
        }
        insertRecap();
      });
    } else {
      insertRecap();
    }
    
    function insertRecap() {
      db.run(`
        INSERT INTO recaps (title, author_id, theme_id, visibility, original_recap_id, original_author_id, original_title) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [title, req.user.id, theme_id, visibility, original_recap_id, original_author_id, final_original_title], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID });
      });
    }
  });
});

// PUT /api/recaps/:id
app.put('/api/recaps/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  const { title, visibility } = req.body;

  // Validation
  if (!title || !visibility) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (title.trim().length === 0 || title.length > 200) {
    return res.status(400).json({ error: 'Title must be between 1 and 200 characters' });
  }

  if (!['public', 'private'].includes(visibility)) {
    return res.status(400).json({ error: 'Invalid visibility value' });
  }
  
  db.run(`
    UPDATE recaps 
    SET title = ?, visibility = ? 
    WHERE id = ? AND author_id = ?
  `, [title, visibility, id, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Recap not found or unauthorized' });
    res.json({ message: 'Updated successfully' });
  });
});

// DELETE /api/recaps/:id
app.delete('/api/recaps/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  
  // First, set original_recap_id to NULL for any recaps derived from this one
  db.run('UPDATE recaps SET original_recap_id = NULL WHERE original_recap_id = ?', [id], (err) => {
    if (err) {
      console.error('Error updating derived recaps:', err);
      return res.status(500).json({ error: err.message });
    }
    
    // Then, delete all pages associated with this recap
    db.run('DELETE FROM pages WHERE recap_id = ?', [id], (err) => {
      if (err) {
        console.error('Error deleting pages:', err);
        return res.status(500).json({ error: err.message });
      }
      
      // Finally, delete the recap itself
      db.run('DELETE FROM recaps WHERE id = ? AND author_id = ?', [id, req.user.id], function(err) {
        if (err) {
          console.error('Error deleting recap:', err);
          return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Recap not found or unauthorized' });
        }
        res.json({ message: 'Deleted successfully' });
      });
    });
  });
});

// ========== PAGES APIs ==========

// POST /api/pages
app.post('/api/pages', isAuthenticated, (req, res) => {
  const { recap_id, image_id, page_order, text_fields } = req.body;

  // Validation
  if (!recap_id || !image_id || page_order === undefined || !text_fields) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!Array.isArray(text_fields)) {
    return res.status(400).json({ error: 'text_fields must be an array' });
  }

  if (page_order < 1) {
    return res.status(400).json({ error: 'page_order must be at least 1' });
  }
  
  // Verify recap ownership and get theme
  db.get('SELECT author_id, theme_id FROM recaps WHERE id = ?', [recap_id], (err, recap) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!recap) return res.status(404).json({ error: 'Recap not found' });
    if (recap.author_id !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });
    
    // Verify image exists and belongs to the same theme
    db.get('SELECT theme_id, text_field_count FROM images WHERE id = ?', [image_id], (err, image) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!image) return res.status(400).json({ error: 'Invalid image ID' });
      if (image.theme_id !== recap.theme_id) {
        return res.status(400).json({ error: 'Image must belong to the same theme as recap' });
      }

      // Verify text_fields array length matches image's text_field_count
      if (text_fields.length !== image.text_field_count) {
        return res.status(400).json({ error: `Image requires exactly ${image.text_field_count} text fields` });
      }

      db.run(`
        INSERT INTO pages (recap_id, image_id, page_order, text_fields) 
        VALUES (?, ?, ?, ?)
      `, [recap_id, image_id, page_order, JSON.stringify(text_fields)], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID });
      });
    });
  });
});

// PUT /api/pages/:id
app.put('/api/pages/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  const { text_fields, image_id } = req.body;
  
  // Get the page first to verify ownership and get recap info
  db.get(`
    SELECT p.*, r.author_id, r.theme_id 
    FROM pages p 
    JOIN recaps r ON p.recap_id = r.id 
    WHERE p.id = ?
  `, [id], (err, page) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!page) return res.status(404).json({ error: 'Page not found' });
    if (page.author_id !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    // Build dynamic SQL based on what's being updated
    let sql = 'UPDATE pages SET ';
    let params = [];
    let updates = [];
    
    if (text_fields !== undefined) {
      if (!Array.isArray(text_fields)) {
        return res.status(400).json({ error: 'text_fields must be an array' });
      }
      updates.push('text_fields = ?');
      params.push(JSON.stringify(text_fields));
    }
    
    if (image_id !== undefined) {
      // Verify new image exists and belongs to same theme
      db.get('SELECT theme_id, text_field_count FROM images WHERE id = ?', [image_id], (err, image) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!image) return res.status(400).json({ error: 'Invalid image ID' });
        if (image.theme_id !== page.theme_id) {
          return res.status(400).json({ error: 'Image must belong to the same theme' });
        }

        // If updating both image and text_fields, verify text_fields length
        if (text_fields && text_fields.length !== image.text_field_count) {
          return res.status(400).json({ error: `New image requires exactly ${image.text_field_count} text fields` });
        }

        updates.push('image_id = ?');
        params.push(image_id);
        executeUpdate();
      });
      return;
    }
    
    executeUpdate();

    function executeUpdate() {
      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }
      
      sql += updates.join(', ');
      sql += ' WHERE id = ?';
      params.push(id);
      
      db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Page not found' });
        res.json({ message: 'Updated successfully' });
      });
    }
  });
});

// DELETE /api/pages/:id
app.delete('/api/pages/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  
  db.run(`
    DELETE FROM pages 
    WHERE id = ? AND recap_id IN (SELECT id FROM recaps WHERE author_id = ?)
  `, [id, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Page not found or unauthorized' });
    res.json({ message: 'Deleted successfully' });
  });
});

// Initialize database and start server
initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });