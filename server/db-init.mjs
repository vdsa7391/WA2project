
import sqlite3 from 'sqlite3';
import bcrypt from 'bcrypt';

const db = new sqlite3.Database('./recaps.db', (err) => {
  if (err) throw err;
  console.log('Connected to SQLite database');
});

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

export const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL
        )
      `);

      // Themes table
      db.run(`
        CREATE TABLE IF NOT EXISTS themes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL
        )
      `);

      // Images table (theme-specific, with text field count)
      db.run(`
        CREATE TABLE IF NOT EXISTS images (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          theme_id INTEGER NOT NULL,
          url TEXT NOT NULL,
          text_field_count INTEGER NOT NULL CHECK(text_field_count IN (1,2,3)),
          FOREIGN KEY (theme_id) REFERENCES themes(id)
        )
      `);

      // Templates table
      db.run(`
        CREATE TABLE IF NOT EXISTS templates (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          theme_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          FOREIGN KEY (theme_id) REFERENCES themes(id)
        )
      `);

      // Template pages (pre-built pages for templates)
      db.run(`
        CREATE TABLE IF NOT EXISTS template_pages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          template_id INTEGER NOT NULL,
          image_id INTEGER NOT NULL,
          page_order INTEGER NOT NULL,
          placeholder_text TEXT,
          FOREIGN KEY (template_id) REFERENCES templates(id),
          FOREIGN KEY (image_id) REFERENCES images(id)
        )
      `);

      // Recaps table
      db.run(`
        CREATE TABLE IF NOT EXISTS recaps (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          author_id INTEGER NOT NULL,
          theme_id INTEGER NOT NULL,
          visibility TEXT NOT NULL CHECK(visibility IN ('public', 'private')),
          original_recap_id INTEGER,
          original_author_id INTEGER,
          original_title TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (author_id) REFERENCES users(id),
          FOREIGN KEY (theme_id) REFERENCES themes(id),
          FOREIGN KEY (original_recap_id) REFERENCES recaps(id),
          FOREIGN KEY (original_author_id) REFERENCES users(id)
        )
      `);

      // Recap pages
      db.run(`
        CREATE TABLE IF NOT EXISTS pages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          recap_id INTEGER NOT NULL,
          image_id INTEGER NOT NULL,
          page_order INTEGER NOT NULL,
          text_fields TEXT,
          FOREIGN KEY (recap_id) REFERENCES recaps(id),
          FOREIGN KEY (image_id) REFERENCES images(id)
        )
      `, (err) => {
        if (err) reject(err);
        else {
          console.log('Tables created successfully');
          seedData().then(resolve).catch(reject);
        }
      });
    });
  });
};

const seedData = async () => {
  // Check if already seeded
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) as count FROM users', async (err, row) => {
      if (err) return reject(err);
      if (row.count > 0) {
        console.log('Database already seeded');
        return resolve();
      }

      try {
        // Hash passwords
        const password1 = await bcrypt.hash('password123', 10);
        const password2 = await bcrypt.hash('password456', 10);
        const password3 = await bcrypt.hash('password789', 10);
      

        db.serialize(() => {
          // Insert users
          db.run('INSERT INTO users (username, password) VALUES (?, ?)', ['alice', password1]);
          db.run('INSERT INTO users (username, password) VALUES (?, ?)', ['bob', password2]);
          db.run('INSERT INTO users (username, password) VALUES (?, ?)', ['charlie', password3]);
          

          // Insert themes
          db.run('INSERT INTO themes (name) VALUES (?)', ['Travel']);
          db.run('INSERT INTO themes (name) VALUES (?)', ['Fitness']);

          // Insert images for Travel theme (theme_id = 1)
          for (let i = 1; i <= 4; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [1, `/images/travel/bg${i}.jpg`, 1]);
          }
          for (let i = 5; i <= 8; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [1, `/images/travel/bg${i}.jpg`, 2]);
          }
          for (let i = 9; i <= 12; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [1, `/images/travel/bg${i}.jpg`, 3]);
          }

          // Insert images for Fitness theme (theme_id = 2)
          for (let i = 1; i <= 4; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [2, `/images/fitness/bg${i}.jpg`, 1]);
          }
          for (let i = 5; i <= 8; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [2, `/images/fitness/bg${i}.jpg`, 2]);
          }
          for (let i = 9; i <= 12; i++) {
            db.run('INSERT INTO images (theme_id, url, text_field_count) VALUES (?, ?, ?)', 
              [2, `/images/fitness/bg${i}.jpg`, 3]);
          }

          // Create templates
          db.run('INSERT INTO templates (theme_id, name) VALUES (?, ?)', [1, 'World Explorer']);
          db.run('INSERT INTO templates (theme_id, name) VALUES (?, ?)', [1, 'Adventure Seeker']);
          db.run('INSERT INTO templates (theme_id, name) VALUES (?, ?)', [2, 'Strength Journey']);
          db.run('INSERT INTO templates (theme_id, name) VALUES (?, ?)', [2, 'Wellness Year']);

          // Template pages for all templates
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [1, 1, 1, '["My amazing year of travel"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [1, 5, 2, '["Countries visited", "12 new destinations"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [1, 9, 3, '["Favorite moment", "Best food", "Most beautiful place"]']);

          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [2, 2, 1, '["Adventures of 2024"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [2, 6, 2, '["Thrilling experiences", "New friends made"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [2, 10, 3, '["Top highlight", "Biggest challenge", "Next goal"]']);

          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [3, 13, 1, '["My fitness transformation"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [3, 17, 2, '["Weight lifted", "PRs achieved"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [3, 21, 3, '["Biggest win", "Hardest workout", "2025 goals"]']);

          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [4, 14, 1, '["A year of wellness"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [4, 18, 2, '["Healthy habits", "Miles run"]']);
          db.run('INSERT INTO template_pages (template_id, image_id, page_order, placeholder_text) VALUES (?, ?, ?, ?)', 
            [4, 22, 3, '["Most proud of", "Lessons learned", "Future plans"]']);

          // Insert original recaps (1-6)
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['My European Adventure', 1, 1, 'public']);
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['Private Travel Memories', 1, 1, 'private']);
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['Running Through 2024', 2, 2, 'public']);
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['Secret Workout Plan', 2, 2, 'private']);
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['Asia Adventures 2024', 3, 1, 'public']);
          db.run('INSERT INTO recaps (title, author_id, theme_id, visibility) VALUES (?, ?, ?, ?)', 
            ['Strength Training Year', 3, 2, 'public'], function(err) {
              if (err) {
                console.error('Error inserting recap 6:', err);
                return reject(err);
              }
              
              // Insert derived recaps
              db.run(`INSERT INTO recaps (title, author_id, theme_id, visibility, original_recap_id, original_author_id, original_title) 
                      VALUES ('Following Bob - My Fitness Goals', 1, 2, 'public', 3, 2, 'Running Through 2024')`, 
              function(err) {
                if (err) console.error('Error inserting recap 7:', err);
              });
              
              db.run(`INSERT INTO recaps (title, author_id, theme_id, visibility, original_recap_id, original_author_id, original_title) 
                      VALUES ('Inspired by Charlie - My Asia Trip', 2, 1, 'public', 5, 3, 'Asia Adventures 2024')`, 
              function(err) {
                if (err) console.error('Error inserting recap 8:', err);
              });
              
              db.run(`INSERT INTO recaps (title, author_id, theme_id, visibility, original_recap_id, original_author_id, original_title) 
                      VALUES ('Following Alice - European Journey', 3, 1, 'private', 1, 1, 'My European Adventure')`, 
              function(err) {
                if (err) {
                  console.error('Error inserting recap 9:', err);
                  return reject(err);
                }
                
                // Now insert pages
                insertPages();
              });
            });
        });

        function insertPages() {
          const pagesToInsert = [
            // Recap 1 (Travel)
            [1, 1, 1, ['My European Adventure']],
            [1, 5, 2, ['15 countries visited', '47 cities explored']],
            [1, 9, 3, ['Best pasta in Rome', 'Northern Lights in Iceland', 'Made lifelong friends']],
            // Recap 2 (Travel)
            [2, 2, 1, ['Private Memories']],
            [2, 6, 2, ['Special moments', 'Personal reflections']],
            [2, 10, 3, ['Life changing experiences', 'Quiet contemplation', 'Found myself']],
            // Recap 3 (Fitness)
            [3, 13, 1, ['Running Through 2024']],
            [3, 17, 2, ['500 miles total', '3 marathons completed']],
            [3, 21, 3, ['Boston Marathon finish', 'New personal record', 'Running club friendships']],
            // Recap 4 (Fitness)
            [4, 14, 1, ['My Secret Training']],
            [4, 18, 2, ['Custom workout split', 'Nutrition plan']],
            [4, 22, 3, ['Significant gains', 'Better recovery', 'Improved performance']],
            // Recap 5 (Travel)
            [5, 3, 1, ['Asia Adventures 2024']],
            [5, 7, 2, ['8 Countries Explored', '25 Cities Visited']],
            [5, 11, 3, ['Amazing street food in Bangkok', 'Made friends in Tokyo', 'Sunrise at Angkor Wat']],
            // Recap 6 (Fitness)
            [6, 15, 1, ['My Strength Journey']],
            [6, 19, 2, ['Deadlift PR: 315 lbs', 'Bench Press: 225 lbs']],
            [6, 23, 3, ['Lost 20 pounds', 'Gained muscle mass', 'Competed in powerlifting meet']],
            // Recap 7 (Fitness - derived)
            [7, 13, 1, ['Inspired by Bob\'s Running Journey']],
            [7, 17, 2, ['Started running program', '300 miles this year']],
            [7, 21, 3, ['First 5K completed', 'Training for half marathon', 'Loving the runner\'s high']],
            // Recap 8 (Travel - derived)
            [8, 4, 1, ['My Own Asia Adventure']],
            [8, 8, 2, ['Followed Charlie\'s route', 'Found hidden gems']],
            [8, 12, 3, ['Temple hopping in Cambodia', 'Night markets', 'Mountain trekking']],
            // Recap 9 (Travel - derived)
            [9, 1, 1, ['Following Alice - European Journey']],
            [9, 5, 2, ['Inspired by Alice\'s travels', '10 European cities']],
            [9, 9, 3, ['Wine tasting in France', 'Art museums', 'Historical landmarks']]
          ];

          let insertedCount = 0;
          const totalPages = pagesToInsert.length;

          pagesToInsert.forEach(([recapId, imageId, pageOrder, textFields]) => {
            db.run(
              'INSERT INTO pages (recap_id, image_id, page_order, text_fields) VALUES (?, ?, ?, ?)',
              [recapId, imageId, pageOrder, JSON.stringify(textFields)],
              (err) => {
                if (err) {
                  console.error(`Error inserting page for recap ${recapId}:`, err);
                  return reject(err);
                }
                
                insertedCount++;
                if (insertedCount === totalPages) {
                  console.log('Database seeded successfully with 9 recaps and 27 pages!');
                  resolve();
                }
              }
            );
          });
        }

      } catch (error) {
        reject(error);
      }
    });
  });
};

export default db;