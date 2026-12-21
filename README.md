# Narxoz Cup

Narxoz Cup is a campus canteen website for Narxoz University students and staff. Visitors can browse the menu, estimate the cost of lunch, find events, reserve seats and send questions. Staff can review submissions and manage events. The site uses HTML, CSS, vanilla JavaScript, Node.js, Express and PostgreSQL. The database-backed card section is **Events**. The food menu is a separate local catalogue.

The snowflake button in the header switches between the New Year and regular designs. The browser saves this choice separately from dark mode. Prices, orders and event listings stay the same in both designs.

## Team and contributions

| Member | Work completed | Main files |
| --- | --- | --- |
| Әділ Фазила | Menu search, sorting, filters and price limits | public/menu.html, public/js/menu.js |
| Ксенбаева Ақбота | Event search, calendar, favourites and reservations | public/events.html, public/js/events.js |
| Азизбек Ерасыл | Contact form, validation and shared site styling | public/contact.html, public/js/contact.js, public/css/style.css |
| Турумова Аида | Home page, featured dishes and meal picker | public/index.html, public/js/home.js |
| Мамышева Бақытнұр | About page, photo gallery and opening hours | public/about.html, public/js/about.js |

## Fixes

The table includes the original project notes, the additional midterm feedback and the final technical review.

| Feedback or problem | What changed | Files |
| --- | --- | --- |
| Events lacked search and category filtering | Search now combines with category, saved events and calendar date. | public/events.html, public/js/events.js |
| The booking form rejected valid emails | The browser checks trimmed addresses and the server validates them again. | public/js/events.js, server.js |
| The contact form did not save messages | A JSON POST persists each valid message and the admin page reads it back. | public/js/contact.js, server.js, public/js/admin.js |
| The contact form needed examples | Name, email, group size and message now show placeholders that disappear on input. Labels remain visible. | public/contact.html |
| Home required horizontal scrolling | Eight favourite dishes now appear in a responsive grid with no carousel controls. | public/index.html, public/js/home.js, public/css/style.css |
| New Year offers were unclear | Each dish shows the saving from its old and current prices. The order shows total savings. | public/js/order.js, public/js/newyear.js, public/css/style.css |
| Staff needed to add New Year events | Admins can mark any event as a New Year event. Visitors can filter the list and calendar. The sample schedule includes four holiday events. | public/admin.html, public/js/admin.js, public/js/events.js, server.js, database/schema.sql, database/seed.sql |
| Some controls had invalid labels or heading levels | Fixed range labels, headings and gallery and stamp semantics. Checked all six HTML pages with Nu HTML Checker. | public/index.html, public/about.html, public/menu.html, public/events.html |
| Bookings existed only in one browser | PostgreSQL updates the seat count and saves the request together. | database/schema.sql, server.js, public/js/events.js |
| The previous build could start with SQLite | The assessment version uses PostgreSQL exclusively and checks the connection on start. | database/setup.js, server.js |
| Visitor messages were publicly readable | Staff access requires a separate admin key. The public navigation has no admin link. | server.js, public/admin.html, public/js/admin.js |
| Opening hours used the visitor's time zone | The website now uses the Almaty campus clock. | public/js/common.js, public/js/about.js |

## How to run on a new computer

1. Install Node.js 24 LTS and PostgreSQL 17 with its local database server. During PostgreSQL setup, remember the password you set for the postgres role. Leave the service running. The default port is 5432.
2. Open the project directory containing package.json. On Windows, type `cmd` in the File Explorer address bar and press Enter.
3. Run `npm ci` to install the locked dependencies. This also creates a local `.gitignore` if missing. Keep `env.example` unchanged and edit only your private `.env` file.
4. Copy `env.example` to `.env`. On Windows CMD use `copy env.example .env` and `notepad .env`. On macOS or Linux use `cp env.example .env` and open the copy in your editor.
5. Replace the example PGPASSWORD with your local database password. Set ADMIN_TOKEN to a different, private key using ASCII letters and digits. Keep both values inside quotes. Save the file. Keep the default database name for automatic setup.
6. Run `npm run setup` once. The script connects to the local postgres database, creates narxoz_cup_final if missing and builds the two tables. It imports 14 events on first creation. If you already ran the earlier PostgreSQL build, keep your local .env and rerun setup once to add the New Year flag and three events. It does not erase existing data or reinsert deleted cards.
7. Run `npm start`. Leave the terminal open and visit [the website](http://localhost:3000/). The private [admin page](http://localhost:3000/admin.html) uses ADMIN_TOKEN from your own .env file.
8. Stop the server with Ctrl+C. On later runs, start the PostgreSQL service if needed and run only `npm start`. For a Russian walkthrough see [Запуск](docs/start-ru.md).

For manual setup, create an empty database and run `database/schema.sql` followed by `database/seed.sql` once in pgAdmin Query Tool. Set PGDATABASE to that database name. Keep .env and node_modules out of version control. The local server listens on 127.0.0.1. Use sample contact details for class demos.

## API

The two POST routes accept JSON and validate it on the server. A validation failure returns 400 and a JSON error message. Database failures are logged on the server and return a short 500 response. For staff requests, the admin page sends an Authorization header with a Bearer token. A wrong key returns 401. A missing server-side key disables staff access with 503.

| Method | Route | What it does | Result |
| --- | --- | --- | --- |
| GET | /api/events | Lists public event cards in date order | 200 array |
| POST | /api/events | Staff add an event, optionally with the newYear boolean | 201 or 400 |
| DELETE | /api/events/:id | Staff remove one event and associated seat reservations | 204 empty or 404 |
| POST | /api/messages | A visitor sends a contact message, a group request or an event reservation | 201 or 400 |
| GET | /api/messages | Staff read submissions with event details, newest first | 200 array |

## PostgreSQL tables

- **events** stores id (SERIAL primary key), title, category, place and image (VARCHAR), is_new_year (BOOLEAN), event_date (DATE), event_time (TIME), capacity and booked (INTEGER), and description (TEXT). Capacity is 1 to 500. The booked count stays between 0 and capacity.
- **messages** stores id (SERIAL primary key), name, email, topic and message (VARCHAR), guests (INTEGER), event_id (nullable INTEGER foreign key to events.id) and created_at (TIMESTAMPTZ). A group request takes 2 to 50 guests. An event reservation requires an event_id and 1 to 10 guests. Ordinary enquiries have neither field.

A reservation uses one SQL statement to update the event only if it is still open and enough seats remain. The returned row creates a linked submission. Other messages survive event deletion. Visitor values go into query parameters such as $1 and $2. The frontend displays names, descriptions and messages with textContent.

## Verification and presentation

- Run `npm test` after setup. The tests use a new isolated PostgreSQL schema with sample data and remove that test schema when done. They check all five routes, validation, admin access, deletion and competing bookings.
- Open [Events](http://localhost:3000/events.html), filter by category and search for a title. Send an invalid and then a valid [contact form](http://localhost:3000/contact.html). Open Admin and refresh the lists, add an event and reload Events. Restart the server and verify that both entries remain. Delete the demonstration event.
- The [six-slide pitch](docs/presentation.pdf) accompanies the live demo. The recommended timing is 30 seconds for the idea, 150 seconds for the demo, 90 seconds for the database, routes and fixes, and 30 seconds for the conclusion.

The New Year prices are sample offers. The catalogue price already includes the discount. The displayed saving is the difference between oldPrice and price.

The order list is for payment at the counter. Favourites and order quantities stay in the browser. Menu prices come from public/data/menu.json. The campus contact number and calendar are demonstration content. Some food illustrations and code improvements were prepared with AI assistance. The team should review every change and be ready to explain the implementation.
