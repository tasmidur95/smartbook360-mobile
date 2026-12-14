# SmartBook360 mobile v2

The new SmartBook360 shop app (sales, stock, dues, purchases, returns, expenses, counter close) as an installable Next.js PWA.
The screens follow the approved HTML design; the data comes from the same `/api/v1` API as `smart-book360-mobile`.

## Run

```powershell
npm install
npm run dev        # http://localhost:3002
```

On sign-in, the API's public demo users (owner / accountant / cashier) are offered when `NEXT_PUBLIC_DEMO_LOGIN=true` (the default in development).

`INTERNAL_API_URL` (default `http://localhost:5019`) is where Next.js forwards `/api/v1/*`. The browser always talks to this app's own
origin, so the API's httpOnly refresh cookie (SameSite=Strict, Path=/api/v1/auth) stays first-party.

`npm run check` runs the typecheck and the unit tests.

## Structure (SOLID)

```
src/
  core/        no knowledge of the shop: http client, auth/session, endpoints, small utils
  domain/      pure business rules and types (cart, documents, register, stock, report): no I/O, fully unit-tested
  data/        API repositories. Each implements an interface from data/ports.ts and talks to the network only through HttpClient
  services/    use cases that combine repositories and domain rules (book a sale, save a document, adjust stock)
  container.ts composition root: the only place that picks concrete classes
  state/       React providers (services, session, shop data, cart, layers, register, drafts, navigation) and hooks
  ui/          components, one folder per kind: common, shell, views (tabs), pages, sheets, screens
  app/         Next.js app router: layout, page, manifest, global CSS (the design's styles)
```

- **Single responsibility** — one reason to change per module: `listQuery` builds query strings, `FetchHttpClient` does transport,
  `AuthService` owns the session, `cart.ts` is only cart math, each sheet is one screen.
- **Open/closed** — a new document kind is a new `DocumentSaver` in the `documents` map; a new product listing is a new `ProductSource`.
- **Liskov** — sale and purchase share `DocumentApi`, so `bookDocument` books either; sale and purchase returns share `ReturnGateway`;
  customers and suppliers share `PartyDirectory`.
- **Interface segregation** — components get small interfaces (`ExpenseRepository`, `StockAdjuster`, `OrderRepository`…) instead of one
  big API object.
- **Dependency inversion** — `domain` and `services` depend on interfaces; `FetchHttpClient`, the repositories and the services are wired
  in `container.ts` and reach components through `ServicesProvider`.

## Behaviour worth knowing

- Money-moving requests carry an `Idempotency-Key` (a UUID) that is kept until the cart/draft changes, so a retry never books twice.
- The register (opening cash, closed for the day) is kept on the device; expected drawer cash = opening + today's cash-account book.
- Needs a connection: there is no offline queue yet (the old app's outbox is not ported).
