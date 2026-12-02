# Felt Studio

An online shop for one seller: handmade felt goods plus other categorised products.
Customers browse and fill a cart without an account, then log in with a one-time SMS code to place an order.

| Part | Stack | Folder |
| --- | --- | --- |
| API | Express 5 · TypeScript · Drizzle ORM · PostgreSQL · JWT · Twilio · Zod | [backend/](backend/) |
| Web | Next.js 16 (App Router) · React 19 · Tailwind 4 · shadcn-style UI · SWR · Zustand · react-hook-form | [frontend/](frontend/) |

## Features

**Customers**
- Home, shop with filters (category incl. subcategories, search, price range, in-stock, sort), product pages with options (colour/size) and their own stock and price. Catalogue pages are server-rendered for SEO.
- Cart works for guests (saved in the browser). At login it is merged into the account cart.
- Phone login: enter number → 6-digit SMS code → done. No passwords. New customers are asked for their name.
- Checkout with saved addresses and cash on delivery. Prices and stock are always re-checked on the server, and stock is decremented atomically so two people can't buy the last item.
- My orders with status tracking; pending orders can be cancelled (stock is restored).

**Seller (admin)**
- Dashboard: sales today/this month, pending orders, top products, low-stock alerts.
- Products: create/edit, multiple images (upload or URL), options with price, "was" price, stock, SKU; show/hide and feature on home page.
- Categories: nested, ordered, can be hidden (hides everything beneath).
- Orders: filter/search, move through Pending → Confirmed → Shipped → Delivered (marks COD paid), or Cancel (restocks).

Admins are users with `is_admin = true` in the database. Phone numbers listed in `ADMIN_PHONES` are made admin when they log in; logging in never removes admin, so to revoke it set `is_admin = false` (and remove the number from `ADMIN_PHONES`). The API checks the database on every admin request, and the web app refreshes the session on each visit, so changes apply without logging out.

## Run it locally

You need Node 20+, pnpm and PostgreSQL.

```bash
# 1. Database: use your own Postgres, or start one with Docker:
docker compose -f local-db.compose.yml up -d

# 2. API
cd backend
pnpm install
cp .env.example .env        # then edit DATABASE_URL, JWT_SECRET, OTP_SECRET, ADMIN_PHONES
pnpm db:migrate             # create tables
pnpm seed                   # optional: sample categories and products
pnpm dev                    # http://localhost:4000/api/v1

# 3. Web (new terminal)
cd frontend
pnpm install
cp .env.example .env.local  # adjust store name, currency, default phone country
pnpm dev                    # http://localhost:3000
```

Without Twilio settings, OTP codes are printed in the API console and shown in a toast on the login page (development only), so you can test the whole flow for free.

## Money

All prices are stored as integers in minor units (paisa): `49900` = Rs. 499. The store uses Nepali rupees (`NPR`), shown as `Rs. 1,23,456`. The admin form takes normal decimal prices and converts them.
Set the same currency in `STORE_CURRENCY` (backend) and `NEXT_PUBLIC_CURRENCY` (frontend).

## Changing the schema

Edit files in `backend/src/db/schema/`, then:

```bash
pnpm db:generate   # writes a new SQL migration in src/db/migrations
pnpm db:migrate    # applies it
```

## Before going live

- **SMS:** create a Twilio account (or swap `SmsService` for MSG91, Sparrow SMS, etc.), buy/verify a sender number and set the `TWILIO_*` variables. Each login costs one SMS.
- **Secrets:** set long random `JWT_SECRET` and `OTP_SECRET`, `NODE_ENV=production`, your real `ADMIN_PHONES`, and `CORS_ORIGINS` to your site's domain.
- **Images:** uploads are saved to `backend/public/uploads` on the server's disk. Back that folder up, or move to S3/Cloudinary if you run more than one server.
- **Online payments:** only cash on delivery is built in. Adding Stripe/Razorpay/eSewa/Khalti means a new `payment_method` value plus a payment step at checkout.
- **Rate limiting:** OTP requests are limited per phone (in the database) and per IP (in memory). Behind several servers, use a shared limiter (e.g. Redis or your proxy).
- **Domain + HTTPS**, and a privacy policy / terms page.
