# TripKhata

A React app and Node.js API for tracking group food expenses, portions, photos, and locations. The frontend and backend are independent packages so they can be published separately; PostgreSQL is hosted by Supabase.

## Project layout

- `frontend/src/features/` contains auth, trip dashboard, and expense features.
- `frontend/src/components/shared/` contains reusable dialogs and loading UI.
- `frontend/src/lib/` contains API and formatting helpers.
- `backend/src/routes/` maps HTTP routes to controllers.
- `backend/src/controllers/` handles request validation and application flows.
- `backend/src/db/` owns the Postgres pool, schema initialization, and transactions.
- `backend/src/middleware/` contains authentication, trip membership, uploads, and error handling.

## Run locally from the project root

1. Install Node.js 22 or newer, then install dependencies separately with `npm install --prefix frontend` and `npm install --prefix backend`.
2. Copy `backend/.env.example` to `backend/.env`. Set `DATABASE_URL` to your Supabase Postgres connection string and replace `JWT_SECRET` with a long random value. Keep these secrets on the backend only.
3. In one terminal run `npm run server` to start the API at `http://localhost:3001`.
4. In another terminal run `npm run dev`, then open the Vite URL. Local API requests use the Vite proxy.

On startup, the backend applies `backend/schema.sql` and additive database migrations. Existing trip ownership is backfilled from the earliest linked member. Use the Supabase session pooler connection string if your network cannot reach the direct database host.

Run `npm test` for backend validation tests, and `npm run lint` to check both packages.

## Publish separately

- **Frontend:** Set the publish root to `frontend/`; build with `npm run build` and publish `frontend/dist/`. Set `VITE_API_URL` in the frontend host to the deployed backend's public origin.
- **Backend:** Set the publish root to `backend/`; install with `npm install` and start with `npm start`. Configure `DATABASE_URL`, `JWT_SECRET`, `PORT`, `FRONTEND_ORIGIN`, `IMAGE_STORAGE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in the backend host. `FRONTEND_ORIGIN` must match the published frontend origin (multiple origins can be comma-separated). Keep the service-role key only in the backend environment; never put it in frontend variables.

Create a **private** Supabase Storage bucket named `tripkhata-expenses` (or use the name configured in `SUPABASE_STORAGE_BUCKET`). Local development defaults to `IMAGE_STORAGE=local`; production defaults to Supabase Storage. Photos uploaded to Supabase are private and the API returns short-lived signed URLs only to trip members. Before deploying existing data, configure the Supabase Storage variables in `backend/.env` and run `npm --prefix backend run migrate:photos` from the project root while the current `backend/uploads/` files are available. The migration reports missing local files instead of silently skipping them. Browser geolocation requires permission and a secure context (HTTPS, or localhost).

## Using the app

- Register, create a trip, and share its invite code.
- Friends can register and join with the code; if the leader added their name first, joining links their account to that existing member.
- Add food or drinks with a regular portion price and an optional extra-portion price entered separately for each person, plus a live camera photo or a photo from the device and each person's quantity. Location permission is requested at sign-in; permitted location is captured automatically when an expense is opened.
- Select a member in the trip roster to open a personal page showing only their expenses, portion prices, date, time, and saved location.
- The trip creator can rename or permanently delete the trip; deletion removes the trip's members, expenses, and stored photos.
- Signed-in trip members can edit expenses, but only the member who created an expense can remove it. Per-person and group totals update from the portions recorded.
