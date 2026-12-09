# Restaurant Platform: Frontend

Next.js 14, React, TypeScript and Tailwind CSS.

## Run it

    npm install
    cp .env.example .env.local
    npm run dev

Open http://localhost:3000.

## Routes

- `/` landing page
- `/m/lakeside-kitchen` guest menu: optional loyalty invitation, categories, search, cart, ordering
- `/dashboard` owner's Today view: sales figures and a live order board
- `/dashboard/menu` menu management: add, edit, sell out, and delete dishes; add categories

## Data mode

With `NEXT_PUBLIC_API_URL` empty, the app runs on sample data held in memory. Set it to the Express gateway URL to use the backend. Endpoints the frontend calls:

- `GET /api/menu/:slug`
- `POST /api/menu/items`
- `PATCH /api/menu/items/:id`
- `DELETE /api/menu/items/:id`
- `POST /api/menu/categories`
- `POST /api/orders`
- `GET /api/orders`
- `PATCH /api/orders/:id/status`
- `GET /api/analytics/overview`

## Not built yet

- Owner sign-in, roles and route protection
- Saving the guest invitation (the form is not stored)
- Customers, QR codes, orders detail, loyalty, rewards, campaigns, automations, referrals, reviews, analytics charts
- The AI menu assistant and AI marketing manager
- Onboarding, staff, branches, settings
- Platform admin area
- Payments (M-Pesa) and receipts
- Realtime updates (the order board polls every 15 seconds)
- React Query for server state (plain fetch for now)
- Tests
