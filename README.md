# Exam #4: "Yearly Recap"
**Student**: s337806 RATHORE KHUSHBOO

## React Client Application Routes

- **Route `/`**: Main homepage displaying all public recaps.
  - The **Navbar** is always visible (except during slideshow).
  - If not logged in: shows "Home" and "Login" links.
  - If logged in: shows "Home", "My Recaps", and "Logout (username)" button.
  - The body shows a grid of public recaps with "View Slideshow" and "Use as Template" buttons.

- **Route `/login`**: Login page with authentication form. Redirects to `/` if already logged in.

- **Route `/profile`**: User's private recap management page (authenticated only).
  - Shows all user's recaps (both public and private) with "View", "Edit", and "Delete" buttons.
  - "Create New Recap" button to start creating.

- **Route `/create`**: Recap creation selection page (authenticated only).
  - Two tabs: "Start from Template" and "Start from Public Recap".
  - Template tab: Choose theme → select template → redirects to editor.
  - Public recap tab: Shows all public recaps (including user's own) → select one → redirects to editor.

- **Route `/edit/:id`**: Recap editor page (authenticated only).
  - Top section: Edit recap title, visibility (public/private), theme (read-only), total pages.
  - "Save" and "Cancel" buttons.
  - Page navigation: Previous/Next buttons to switch between pages.
  - Left side: Page preview with background image.
  - Right side: Text field editor (1-3 fields based on image) and page management (Add/Delete page, Change image).

- **Route `/recaps/:id`**: Fullscreen slideshow view.
  - Header shows recap title.
  - Main area displays current page with background image and text overlays.
  - Footer shows page counter (X/Y) and Previous/Next buttons.
  - Keyboard navigation: Arrow keys (← →) and Escape to exit.
  - Close button (✕) navigates back to previous page.

## API Server

### Authentication APIs

**1. POST `/api/login`** - Authenticate a user and start session.
- **Request Body**: `{ "username": string, "password": string }`
- **Response Body**: `{ "user": { "id": integer, "username": string } }`
- **Errors**: 
  - `401 Unauthorized` → incorrect username or password

**2. POST `/api/logout`** - End the current user session.
- **Request Parameters & Body**: None
- **Response**: `{ "message": "Logged out successfully" }`
- **Errors**: None

**3. GET `/api/session`** - Get current session information.
- **Request Parameters**: None
- **Response Body**: `{ "user": { "id": integer, "username": string } }` or `{ "user": null }`
- **Errors**: None

### Themes APIs

**4. GET `/api/themes`** - Get all available themes.
- **Request Parameters**: None
- **Response Body**: Array of themes `[{ "id": integer, "name": string }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch themes

### Templates APIs

**5. GET `/api/templates/:themeId`** - Get all templates for a specific theme.
- **Request Parameters**: `themeId` (integer)
- **Response Body**: Array of templates `[{ "id": integer, "theme_id": integer, "name": string, "theme_name": string }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch templates

**6. GET `/api/templates/:id/pages`** - Get all pages for a template.
- **Request Parameters**: `id` (integer - template ID)
- **Response Body**: Array of template pages with images `[{ "id": integer, "template_id": integer, "image_id": integer, "page_order": integer, "placeholder_text": string (JSON), "url": string, "text_field_count": integer }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch template pages

### Images APIs

**7. GET `/api/images/:themeId`** - Get all images for a specific theme.
- **Request Parameters**: `themeId` (integer)
- **Response Body**: Array of images `[{ "id": integer, "theme_id": integer, "url": string, "text_field_count": integer }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch images

### Recaps APIs

**8. GET `/api/recaps/public`** - Get all public recaps.
- **Request Parameters**: None
- **Response Body**: Array of public recaps `[{ "id": integer, "title": string, "author_id": integer, "author_name": string, "theme_id": integer, "theme_name": string, "visibility": "public", "original_recap_id": integer|null, "original_author_id": integer|null, "created_at": datetime }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch recaps

**9. GET `/api/recaps/my`** - Get all recaps for the logged-in user (authenticated).
- **Request Parameters**: None
- **Response Body**: Array of user's recaps `[{ "id": integer, "title": string, "theme_id": integer, "theme_name": string, "visibility": string, "created_at": datetime }, ...]`
- **Errors**: 
  - `401 Unauthorized` → not authenticated
  - `500 Internal Server Error` → failed to fetch recaps

**10. GET `/api/recaps/:id`** - Get a specific recap by ID.
- **Request Parameters**: `id` (integer)
- **Response Body**: Recap object `{ "id": integer, "title": string, "author_id": integer, "author_name": string, "theme_id": integer, "theme_name": string, "visibility": string, "original_recap_id": integer|null, "original_author_id": integer|null, "original_author_name": string|null, "original_title": string|null, "created_at": datetime }`
- **Errors**: 
  - `403 Forbidden` → trying to access private recap of another user
  - `404 Not Found` → recap not found
  - `500 Internal Server Error` → failed to fetch recap

**11. GET `/api/recaps/:id/pages`** - Get all pages for a specific recap.
- **Request Parameters**: `id` (integer - recap ID)
- **Response Body**: Array of pages `[{ "id": integer, "recap_id": integer, "image_id": integer, "page_order": integer, "text_fields": string (JSON), "url": string, "text_field_count": integer }, ...]`
- **Errors**: 
  - `500 Internal Server Error` → failed to fetch pages

**12. POST `/api/recaps`** - Create a new recap (authenticated).
- **Request Body**: `{ "title": string, "theme_id": integer, "visibility": "public"|"private", "original_recap_id": integer|null, "original_title": string|null }`
- **Response Body**: `{ "id": integer }` (ID of created recap)
- **Errors**: 
  - `400 Bad Request` → missing required fields, invalid visibility, invalid theme, theme mismatch with original, cannot derive from private recap, title length invalid
  - `401 Unauthorized` → not authenticated
  - `500 Internal Server Error` → failed to create recap

**13. PUT `/api/recaps/:id`** - Update a recap (authenticated).
- **Request Parameters**: `id` (integer)
- **Request Body**: `{ "title": string, "visibility": "public"|"private" }`
- **Response Body**: `{ "message": "Updated successfully" }`
- **Errors**: 
  - `400 Bad Request` → missing fields, invalid title length, invalid visibility
  - `401 Unauthorized` → not authenticated
  - `404 Not Found` → recap not found or unauthorized
  - `500 Internal Server Error` → failed to update

**14. DELETE `/api/recaps/:id`** - Delete a recap (authenticated).
- **Request Parameters**: `id` (integer)
- **Response Body**: `{ "message": "Deleted successfully" }`
- **Errors**: 
  - `401 Unauthorized` → not authenticated
  - `404 Not Found` → recap not found or unauthorized
  - `500 Internal Server Error` → failed to delete

### Pages APIs

**15. POST `/api/pages`** - Create a new page for a recap (authenticated).
- **Request Body**: `{ "recap_id": integer, "image_id": integer, "page_order": integer, "text_fields": array }`
- **Response Body**: `{ "id": integer }` (ID of created page)
- **Errors**: 
  - `400 Bad Request` → missing fields, invalid image, text_fields not array, page_order < 1, image theme mismatch, text_fields length mismatch
  - `401 Unauthorized` → not authenticated
  - `403 Forbidden` → unauthorized
  - `404 Not Found` → recap not found
  - `500 Internal Server Error` → failed to create page

**16. PUT `/api/pages/:id`** - Update a page (authenticated).
- **Request Parameters**: `id` (integer)
- **Request Body**: `{ "text_fields": array, "image_id": integer }` (either or both)
- **Response Body**: `{ "message": "Updated successfully" }`
- **Errors**: 
  - `400 Bad Request` → no fields to update, text_fields not array, invalid image, image theme mismatch, text_fields length mismatch
  - `401 Unauthorized` → not authenticated
  - `403 Forbidden` → unauthorized
  - `404 Not Found` → page not found
  - `500 Internal Server Error` → failed to update

**17. DELETE `/api/pages/:id`** - Delete a page (authenticated).
- **Request Parameters**: `id` (integer)
- **Response Body**: `{ "message": "Deleted successfully" }`
- **Errors**: 
  - `401 Unauthorized` → not authenticated
  - `404 Not Found` → page not found or unauthorized
  - `500 Internal Server Error` → failed to delete

## Database Tables

**Table `users`** – contains user authentication information
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique user identifier
- `username` (TEXT, UNIQUE, NOT NULL) – username for login and display
- `password` (TEXT, NOT NULL) – hashed and salted password (bcrypt)

**Table `themes`** – contains available themes
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique theme identifier
- `name` (TEXT, UNIQUE, NOT NULL) – theme name (e.g., "Travel", "Fitness")

**Table `images`** – contains theme-specific background images
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique image identifier
- `theme_id` (INTEGER, NOT NULL, FOREIGN KEY → themes.id) – associated theme
- `url` (TEXT, NOT NULL) – image path/URL
- `text_field_count` (INTEGER, NOT NULL, CHECK IN (1,2,3)) – number of text fields this image supports

**Table `templates`** – contains pre-made templates
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique template identifier
- `theme_id` (INTEGER, NOT NULL, FOREIGN KEY → themes.id) – associated theme
- `name` (TEXT, NOT NULL) – template name (e.g., "World Explorer")

**Table `template_pages`** – contains pre-configured pages for templates
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique template page identifier
- `template_id` (INTEGER, NOT NULL, FOREIGN KEY → templates.id) – associated template
- `image_id` (INTEGER, NOT NULL, FOREIGN KEY → images.id) – background image
- `page_order` (INTEGER, NOT NULL) – order of page in template
- `placeholder_text` (TEXT) – JSON array of placeholder text for fields

**Table `recaps`** – contains user-created recaps
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique recap identifier
- `title` (TEXT, NOT NULL) – recap title
- `author_id` (INTEGER, NOT NULL, FOREIGN KEY → users.id) – creator of the recap
- `theme_id` (INTEGER, NOT NULL, FOREIGN KEY → themes.id) – recap theme
- `visibility` (TEXT, NOT NULL, CHECK IN ('public', 'private')) – visibility setting
- `original_recap_id` (INTEGER, FOREIGN KEY → recaps.id) – if derived, ID of original recap
- `original_author_id` (INTEGER, FOREIGN KEY → users.id) – if derived, ID of original author
- `original_title` (TEXT) – if derived, title of original recap
- `created_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) – creation timestamp

**Table `pages`** – contains pages for user recaps
- `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) – unique page identifier
- `recap_id` (INTEGER, NOT NULL, FOREIGN KEY → recaps.id) – associated recap
- `image_id` (INTEGER, NOT NULL, FOREIGN KEY → images.id) – background image
- `page_order` (INTEGER, NOT NULL) – order of page in recap
- `text_fields` (TEXT) – JSON array of text content for fields

## Main React Components

**Header** (in `Navbar.jsx`): Displays the top navigation bar. Shows "Home" link for all users. For logged-in users, shows "My Recaps" link and "Logout (username)" button. For guests, shows "Login" link. Uses `useLocation` hook to highlight the active route.

**LoginForm** (in `LoginPage.jsx`): Handles user authentication. Collects username and password, validates input, and calls the login API. Shows error messages for invalid credentials.

**App** (in `App.jsx`): Main application container. Manages authentication state, loads session on mount, provides routing for all pages. Protects authenticated routes by redirecting to login if not authenticated.

**HomePage** (in `HomePage.jsx`): Landing page showing all public recaps in a grid. Each recap card shows title, author, theme, and derivation info (if applicable). Provides "View Slideshow" button for all users and "Use as Template" button for logged-in users. "Use as Template" directly creates a derived recap and opens the editor.

**ProfilePage** (in `ProfilePage.jsx`): User's recap management page. Shows all user's recaps (public and private) in a grid with visibility badges. Each card has "View", "Edit", and "Delete" buttons. "Create New Recap" button navigates to creation flow.

**CreateRecapPage** (in `CreateRecapPage.jsx`): Recap creation wizard with two tabs. "Start from Template" tab: allows selecting theme, then choosing from available templates. "Start from Public Recap" tab: shows user's own public recaps separately from others' public recaps, each with "Use as Base" and "Preview" buttons. Creates the recap and pages, then navigates to editor with `?new=true` flag.

**RecapEditorPage** (in `RecapEditorPage.jsx`): Comprehensive recap editor. Top card shows recap settings (title, visibility, theme, page count) with "Save" and "Cancel" buttons. "Cancel" deletes recap if `?new=true` flag is present (new recap), otherwise just exits. Page navigation card with Previous/Next buttons and page counter. Left column shows page preview with background image and text overlay, plus "Change Background Image" button. Right column has text field editor (responsive grid based on field count) and page management card with "Add New Page" and "Delete This Page" buttons. Image selection modal filters images by theme and shows text field count for each. All changes validated before saving.

**SlideshowPage** (in `SlideshowPage.jsx`): Fullscreen slideshow viewer. Header shows recap title with close button. Main area displays current page with background image and centered text overlays. Footer shows page navigation (Previous/Next buttons) and page counter. Supports keyboard navigation (arrow keys and Escape). Close button and Escape key use `navigate(-1)` to return to previous page.

## Screenshots

### Recap Editor
![Recap Editor](./client/public/images/screenshots/createRecap.png)
*Recap editing interface showing settings, page navigation, preview, text fields, and page management*

### Slideshow View
![Slideshow](./client/public/images/screenshots/slideshow.png)
*Fullscreen slideshow presentation with navigation controls*

## Users Credentials

- **alice** / password123
- **bob** / password456
- **charlie** / password789

