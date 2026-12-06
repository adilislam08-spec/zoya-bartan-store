# ZOYA Bartan Store

A responsive storefront and owner dashboard built with HTML, CSS, vanilla JavaScript, Node.js, Express and MongoDB.

## Included
- Responsive home page designed for a stainless-steel kitchenware store
- Product listing, search, category filters and price sorting
- Shopping cart stored in the browser
- Customer order request form connected to `POST /api/orders`
- Owner login, add/delete products and order status management
- **Product photos**: owner can take a photo with the phone camera, pick from the gallery, or paste an image link (2 to 5 photos per product, first one is the main photo). Uploaded photos are shrunk in the browser and stored in MongoDB (served from `/api/images/:id`), so they survive Render restarts
- **MRP + discounted price**: customers see the MRP struck through, the discounted price and a % OFF label
- Existing MongoDB models and API routes retained

## Run locally on your Mac
1. Install Node.js 20 or newer.
2. Open this project folder in VS Code.
3. In VS Code, open **Terminal → New Terminal**.
4. Install packages:
   ```bash
   npm install
   ```
5. Copy `.env.example` to `.env` in the project root and fill in your MongoDB Atlas URI, a long random JWT secret, and owner email/password.
6. Start the server:
   ```bash
   npm start
   ```
7. Open `http://localhost:5000` in your browser. Keep the terminal running while you use the site.

The frontend and backend are served from the same Express server, so you do not need to start a separate frontend server.

## Product categories
The current backend product schema does not have a category field. The storefront guesses a category from the product name/description for filtering. For accurate categories in a production version, add a validated category field to the Product model and update the owner form and API.

## Deploy to Render
1. Create a private GitHub repository and upload the project files. Do **not** upload `.env`.
2. In Render, create a **Web Service** connected to that repository.
3. Build command: `npm install`; start command: `npm start`.
4. Add environment variables in Render: `MONGODB_URI`, `JWT_SECRET`, `OWNER_EMAIL`, `OWNER_PASSWORD`. Render provides `PORT` automatically.
5. In MongoDB Atlas, allow network access for your deployment (prefer restricted access where supported; avoid leaving broad access enabled longer than needed).
6. Deploy, then test the home page, owner login, adding a product, a test order and order status updates.

## Before taking real orders
This is an order-request demo, not a complete payment-enabled commerce system. Add a payment gateway only after its account is configured, add rate limiting and stricter input validation, confirm stock changes are safe under concurrent orders, add privacy/return/delivery policies, and replace the sample contact email in `public/app.js` with your real store contact. Photos are stored in MongoDB (about 100-300 KB each after shrinking). For a very large catalogue, move them to object storage such as Cloudinary or S3.

Old products (added before this update) still work: their single image is shown as one photo and their price is treated as the selling price with no discount.
