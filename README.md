# Multi-Tenant SaaS Store - Frontend

Angular 20 app for the multi-tenant store. It has three parts: the platform admin (`admin.domain`),
the merchant dashboard (`admin.domain/admin`, the store comes from the signed-in account) and the public store (`store.domain`).

Backend repo: [multi-tenant-saas-back](https://github.com/Ahmedmousa20/multi-tenant-saas-back)

## Stack

- Angular 20, TypeScript 5.9
- PrimeNG 20, Angular Material, PrimeIcons
- Tailwind CSS 4, SCSS
- RxJS
- cast-response
- ngx-translate (Arabic / English, RTL)
- Reactive Forms with custom validators
- Jasmine / Karma

## Folder structure

    src/
      abstracts/           base service, base model, base list and popup components
      mixins/              cloner, has-service, register-service, on-destroy
      models/              Product, Category, Order, Tenant...
      model-interceptors/  send / receive logic for each model
      services/            one service per API resource
      resolvers/           load data before the route opens
      guards/              auth, guest, host, store-open
      http-interceptors/   auth and loading interceptors
      validators/          custom form validators
      layout/              auth, admin and store layouts
      shared/              small reusable components
      views/               pages

## UI guidelines

- Use the Orders palette from `src/styles.scss`. Use pale blue-gray for the page canvas, white for
  panels, navy for navigation, and blue for primary actions and focus. Reserve red, green, and amber
  for error, success, and warning states.
- Use the existing app font, PrimeNG controls, shared buttons, and 14px panel radius. Use the
  workspace styles for admin headings, page gutters, filters, and table containers.
- Stack forms on narrow screens and let wide tables scroll inside their own container. Use logical
  CSS properties so Arabic mirrors the layout. Keep numbers and URLs left-to-right where needed.
- Keep keyboard focus visible. Show localized loading, empty, and error feedback, and offer a retry
  when a data request can be repeated.

## How the generic CRUD works

The idea is that a new page should only need a model, a service and a component, without writing
the same HTTP and table code again.

### cast-response

HttpClient gives back plain objects, so you can't call methods on them. cast-response fixes that.
The service tells it which class to use:

```ts
@CastResponseContainer({
  $default: { model: () => Product },
  $pagination: { model: () => PaginatedList<Product>, shape: { 'list.*': () => Product } },
})
@Injectable({ providedIn: 'root' })
export class ProductService extends BaseCrudService<Product> {
  serviceName = 'ProductService';
  getUrlSegment() { return this.urlService.URLS.PRODUCTS; }
}
```

That's the whole service. `load`, `loadPaginated`, `getById`, `create`, `update` and `delete`
come from `BaseCrudService`, and each of them has `@CastResponse()` on it.

Each model has its own interceptor:

- `receive()` runs when data comes from the API (for example it sets `images` to `[]` when it's null)
- `send()` runs before saving (it converts numbers and turns empty strings into null)

`GeneralInterceptor` runs on every model and removes internal fields the API doesn't accept.

### BaseCrudModel

Models extend `BaseCrudModel<Model, Service>`, so they can call `save()`, `create()`, `update()`
and `delete()` themselves. Every service registers itself by name in a registry, and the model
looks its service up from there, so models and services don't import each other.

### BaseListComponent / BasePopupComponent

`BaseListComponent` handles paging, search, opening the dialog and reloading after save.
`BasePopupComponent` has one save flow for every form:

    validate -> beforeSave -> prepareModel -> model.save() -> afterSave

It uses `exhaustMap`, so clicking save twice doesn't send two requests.

## Run

The API should be running on http://localhost:5003 (`proxy.conf.json` forwards `/api` and `/uploads` to it).

    npm install
    npm start

Open the app through a subdomain, not plain localhost:

- http://admin.localhost:4200 : the one login for everyone. The platform owner lands on Tenants, a merchant or staff member on their store dashboard (`/admin/...`)
- http://brand1.localhost:4200 : public store of `brand1` (old `brand1.localhost:4200/admin` links forward to the admin host)

