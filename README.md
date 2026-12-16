# HostDesk
## Description

HostDesk is a web app for restaurant hosts that replaces paper waiting lists. Hosts are able to add parties manually, see an estimated wait, call and seat guests, assign servers and book reservations for customers. Charts show the amount of customers each server receives and how many customers there are in total for the day. Phone numbers are checked with the Numverify API.

## Target browsers
- Desktop: Chrome, Safari, Firefox
- Tablet and phone: Safari on Apple devices and Chrome on Android

## Developer Manual

Front end: HTML, CSS, JavaScript, located in public/
Front end libraries: Chart.js 4.4.1, SweetAlert2 11.14.5, loaded from jsDelivr
Back end: Node.js and Express, located in index.js and lib/
Database: Supabase(SQL), located in supbase/schema.sql
External API: Numverify, located in lib/phone.js
Hosting: Vercel, locaated in vercel.json

### Installation
Need Node.js 22, a Supabase project, and a Numverify access key

1. Clone the repository and enter it
2. Run npm install in the terminal
3. In Supabase, open SQL editor and run supabase/schema.sql. Enter the server names at the bottom to match staff
4. Modify .env and replace the values

SUPABASE_URL - Project URL
SUPABASE_KEY - Secret key
NUMVERIFY_KEY - Numverify access key
PORT - Local port(default 3000)

### Running the Application
- In the terminal, run npm start and then open https://localhost:3000
- Auto restart while editing - npm run dev
- Vercel: import the GitHub repo, add SUPABASE_URL, SUPABASE_KEY, and NUMVERIFY_KEY under Settings, Environment Variables, then deploy.

### Tests
Run npm test. The tests uses Node's test runner using a fake Numverify. The test covers phone formatting, wait estimates, seating flow, input validation and reservation arrival.

### API
All bodies are JSON. Errors return { "error": "message" } with status 400(bad input), 409 (record already changed), 422 (invalid phone) or 500.

GET /api/validate-phone?number= - Checks a number with Numverify and returns valid if it is a real number, used by Dashboard and Reservations.
POST/api/parties - Reads waiting and called parties, oldest reservation is put first, used in Home and Dashboard.
POST /api/parties - Writes the parties' name, party size, phone number, and additional notes, used in Dashboard.
PATCH /api/parties/:id - Changes the information of a party such as marking them as called, seated, left, or canceled, used in Dashboard.
GET /api/servers - Checks how busy a server is based on the amount of tables and customers they have, used in Dashboard.
GET /api/stats?since=ISO_DATE - Checks the total amount of parties and customers that were added to the system, used by Home and Dashboard.
GET /api/reservations - Checks which reservations are coming up and returns booked reservations that were booked up to 12 hours ago, used by Home and Reservations.
POST /api/reservations - Writes in a reservation that was input into the system, used by Reservations.
PATCH /api/reservations/:id - Updates the reservation to either arrived or cancelled, used by Reservations.

### Known bugs and limitations
- No login, anyone with the URL can use it, including guests although it should only be accessed by the Host
    - Only one restaurant can use this at a time
- Wait estimates have a fixed formula and ignore real table availability
- Dashboard refreshes every 30 seconds, so two devices can have different information
- Servers can only be added or deleted in Supabase

### Road map
1. Staff login.
2. Table map with wait estimates based on past seating times
3. Screen for managing servers and shifts
4. Email validation with Mailboxlayer as a backup contact