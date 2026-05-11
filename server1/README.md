# Seller Backend (`sserver`)

Node.js + Express backend for:
- Seller registration/login
- OTP verification flows
- Profile Information page data
- Shop/Space Information page data

## Tech Stack
- Express
- PostgreSQL (Neon) for core seller data (`seller_users`, `seller_shops`)
- MongoDB for OTP documents
- JWT auth

## Run
1. `cd sserver`
2. `npm install`
3. Update `.env` if needed
4. `npm run dev`

Server starts on `http://localhost:5001` by default.

## Data Model Mapping

### `seller_users` table
Maps Profile Information (person operating account):
- Full Name, `user_id`, profile photo, email, phone
- DOB, gender, nationality
- Personal address
- Optional: short bio, social links, alternate contact
- `email_verified`, `phone_verified`

### `seller_shops` table
Maps Shop / Space Information (public-facing):
- `shop_id`, space/shop name, space type
- category/subcategory + categories/specialties arrays
- logo/banner, description, established year
- business contact
- location type + public address
- operating hours + holiday mode

## Required IDs at Registration
On `POST /api/auth/register`, backend generates both:
- `user_id` (person/account)
- `shop_id` (shop/space)

Both are stored and returned in response.

## API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/verify-otp`
- `POST /api/auth/resend-otp`
- `POST /api/auth/request-contact-change-otp` (auth)
- `POST /api/auth/verify-contact-change-otp` (auth)

Compatibility endpoint for current frontend:
- `POST /api/seller/resend-otp`

### Profile Info
- `GET /api/profile/me` (auth)
- `PUT /api/profile/me` (auth)

### Shop/Space Info
- `GET /api/shop/me` (auth)
- `PUT /api/shop/me` (auth)

## Notes about OTP
- During registration, OTP is issued for both email and phone.
- In development, response includes `otpPreview` for quick testing.
- Changing email/phone through profile requires OTP endpoints.

## Frontend Integration Notes
- Login request payload must be:
  - `{ "emailOrPhone": "...", "password": "..." }`
- Registration payload supports:
  - `{ fullName, email, phone, password, spaceName, spaceType, category, subcategory }`
  - plus arrays from existing frontend: `categories`, `specialties`
