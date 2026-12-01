# lights.bio

## UPI offer (e.g. 50% off on all products, UPI payments only)

Set these in `server/.env` and restart the server. The discount is calculated on the
server, so a customer cannot get it on Cash on Delivery.

```env
UPI_DISCOUNT_PERCENT=50      # % off every UPI order (0–90). Never applied to COD.
COD_ENABLED=true             # false = UPI-only store (COD hidden at checkout and refused by the API)
COD_DISCOUNT_PERCENT=25      # % off Cash on Delivery orders (0 = none)
COD_ADVANCE=99               # ₹ paid online (Razorpay) to confirm a COD order, rest in cash (0 = none)

CAMPAIGN_ENABLED=true        # turns on the offer banner, homepage popup, gift box and checkout perks
CAMPAIGN_ENDS=2026-12-31     # optional – offer banner/popup stop after this day (India time)
CAMPAIGN_BANNER=             # optional – custom top-strip text (auto-built when empty)
CAMPAIGN_GIFT=true           # free surprise gift with every UPI order (flagged on the order for packing)
```

What customers see while the campaign is on:

- Offer text in the top ticker on every page
- "GET 50% OFF" popup when the site first opens on the homepage (once per visit)
- Gift box on the homepage that opens on scroll and lists the offer
- UPI price (with the original price struck through) on every product page
- At checkout: UPI pre-selected, "You saved ₹…" confetti, offer perks under the UPI option,
  discount + free gift in the order summary, and a reminder on the UPI QR/payment screen
- Discount % and free gift on the order confirmation page, the confirmation email and the admin order view

`GET /api/store/config` returns these settings to the storefront.

## Admin panel (`/admin`)

Log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env` (plus `JWT_SECRET`).

- **Dashboard** – today's sales, revenue, orders, customers, COD to collect, 14-day revenue chart,
  order status counts, recent orders and low stock
- **Orders**, **Products**, **Subscribers** – as before (new-order count shown on the Orders menu item)
- **Customers** – everyone who has ordered, grouped by mobile number: search, New / Returning filters,
  sorting, order history per customer and CSV export
- **Coupons** – create % or ₹ off codes with minimum order, max discount, UPI-only / COD-only,
  start / end dates, total and per-customer limits; pause, edit or delete them.
  Customers enter the code at checkout. The coupon comes off first, then the UPI offer % is applied.
- **Light / dark mode** switch at the bottom of the sidebar (and in the phone top bar)

## Cash on Delivery with a ₹99 advance

With `COD_ADVANCE=99`, a COD order shows a ₹99 Razorpay payment (QR / link) at checkout.
The order is confirmed, and stock is taken, only once that ₹99 is paid; the rest is collected
in cash. The checkout, order page, tracking page, confirmation email and admin panel show
"paid online" and "to collect on delivery", and Shiprocket is told to collect only the rest.
Needs Razorpay keys — without them COD orders are placed with no advance.
