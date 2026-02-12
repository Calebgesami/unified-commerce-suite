

# Unified Platform: About, E-commerce, Ticketing & Gallery

A full-featured web application with four distinct sections — a clothing store, event ticketing, admin-managed gallery, and company information — all powered by M-Pesa payments and managed by a small admin team.

---

## Phase 1: Foundation & Authentication

### Navigation & Layout
- **Shared layout** with a top navigation bar linking all four sections: About, Shop, Tickets, Gallery
- Responsive design — mobile-first, hamburger menu on small screens
- Modern, clean aesthetic with consistent branding throughout
- Footer with contact info, social links, and quick navigation

### Authentication & Admin Roles
- **Supabase Auth** with email/password login for admin team members
- **Role-based access control** using a `user_roles` table (admin, editor roles)
- Admin login page at `/admin` — no public signup (admins are invited)
- Protected admin dashboard accessible only to authenticated users with proper roles
- Public pages (Shop, Tickets, Gallery, About) accessible to everyone without login

---

## Phase 2: About Section

### Marketing / Company Page
- Hero section with brand story and visual imagery
- Company mission, team, and values sections
- Contact information and social media links
- Clean, modern layout — mostly static content that can be edited via the admin panel later

---

## Phase 3: E-commerce — Clothing Store

### Product Catalog (Public)
- Product listing page (`/shop`) with grid layout showing product images, names, and prices
- Filter and sort by category (e.g., Men, Women, Accessories), price range, and size
- Product detail page with image gallery, size/color variant selection, description, and price
- Stock availability indicator
Ability for admin to add and delete products 
### Shopping Cart
- Add-to-cart with variant (size/color) selection
- Cart sidebar or dedicated cart page showing items, quantities, and totals
- Ability to update quantities or remove items
- Cart persisted in local storage for guest users

### Checkout & M-Pesa Payment
- Checkout form collecting customer name, phone number, and delivery address
- **M-Pesa STK Push** integration — customer enters phone number, receives push notification to confirm payment
- Order summary before payment initiation
- Real-time payment status updates (pending → processing → confirmed/failed)
- Order confirmation page with M-Pesa receipt number

### Admin: Product Management
- Dashboard to add, edit, and delete products
- Manage product variants (sizes, colors) and inventory stock levels
- Upload product images (stored in Supabase Storage)
- View and manage orders — see order status, payment confirmation, and customer details

---

## Phase 4: Ticketing System

### Event Listings (Public)
- Events page (`/tickets`) showing upcoming events in card layout
- Event detail page with date, time, venue, description, and ticket pricing
- Multiple ticket types per event (e.g., Regular, VIP) with different prices and quantities

### Ticket Purchase
- Select ticket type and quantity
- Checkout with customer name and phone number
- **M-Pesa STK Push** payment (same integration as e-commerce)
- Digital ticket confirmation with unique ticket code/reference
- Option to view purchased tickets via a reference lookup

### Admin: Event & Ticket Management
- Create, edit, and delete events
- Set ticket types, pricing, and available quantities per event
- View ticket sales and attendee lists
- Monitor real-time ticket availability

---

## Phase 5: Gallery

### Public Gallery
- Grid/masonry layout gallery page (`/gallery`) displaying images and videos
- Organized by albums or categories
- Lightbox view for full-size images
- Optional captions and descriptions

### Admin: Gallery Management
- Upload images and videos via drag-and-drop interface (stored in Supabase Storage)
- Create and manage albums/categories
- Add, edit, or delete gallery items with metadata (title, description, category)
- Reorder items within albums

---

## Phase 6: M-Pesa Integration (Backend)

### Supabase Edge Functions
- **STK Push initiation** edge function — securely calls M-Pesa Daraja API to trigger payment prompts
- **Callback handler** edge function — receives M-Pesa payment confirmations and updates order/ticket status
- Secure credential storage using Supabase Secrets (consumer key, consumer secret, passkey)
- **Idempotency handling** — prevent duplicate payment requests using unique transaction references
- **Payment tracking** — database table for all transactions with status, M-Pesa receipt numbers, timestamps, and linked order/ticket references
- **Retry/reconciliation** — mechanism to check payment status for callbacks that may have been missed

---

## Phase 7: Admin Dashboard

### Unified Admin Panel
- Dashboard home with summary stats: recent orders, ticket sales, total revenue
- Navigation between product management, order management, event management, ticket sales, and gallery management
- Team access — multiple admins can log in with their own accounts
- Activity overview showing recent actions

---

## Database Design (Supabase/PostgreSQL)

### Core Tables
- **profiles** — admin user profiles linked to Supabase Auth
- **user_roles** — role assignments (admin, editor) for team members
- **products** — clothing items (name, description, price, category, images)
- **product_variants** — size/color variants with individual stock levels
- **orders** — customer orders (name, phone, address, status, total)
- **order_items** — line items linking orders to product variants
- **events** — event details (name, date, venue, description)
- **ticket_types** — ticket categories per event (name, price, quantity available)
- **ticket_sales** — individual ticket purchases linked to events and payments
- **gallery_albums** — album/category groupings
- **gallery_items** — individual media items (file URL, title, description, album)
- **payments** — all M-Pesa transactions (reference, status, receipt number, amount, linked order/ticket)

### File Storage
- **Supabase Storage** buckets for product images, gallery media, and event banners
- Only file URLs stored in the database — never binary data

