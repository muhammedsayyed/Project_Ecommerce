# Category & Brand Technical Implementation Plan

This plan covers the Category and Brand assignment for the `ecommerce` project. It uses the existing NestJS modules, ESM imports, Mongoose, `DatabaseRepository`, DTO validation, and repository patterns. The project does not currently have cloud storage or authentication guards, so image uploads and role protection are listed as follow-up work after those foundations are added.

---

## 1. Schema Design

Both schemas should live under `src/model/` alongside `user.model.ts`:
- `src/model/category.model.ts`
- `src/model/brand.model.ts`

Both should share a common lifecycle status enum (either reusing `UserStatusEnum` pattern as a new `CatalogStatusEnum` in `src/common/enum/catalog.enum.ts`: `ACTIVE`, `ARCHIVE`, `DELETED`) and enable `{ timestamps: true, autoIndex: true, toObject: { virtuals: true }, toJSON: { virtuals: true }, strictQuery: true }`.

### 1.1 Category Schema (`Category`)

| Field | Type | Required | Unique | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| `_id` | `Types.ObjectId` | Auto | Yes | Generated | Primary key |
| `name` | `String` | Yes | Yes (partial/active) | — | Trimmed, `minLength: 2`, `maxLength: 50` |
| `slug` | `String` | Yes | Yes | Derived from `name` | Lowercase URL-friendly identifier (generated in `pre('save')` / `pre('findOneAndUpdate')`) |
| `description` | `String` | No | No | `undefined` | Trimmed, `maxLength: 500` |
| `image` | `String` | No | No | `undefined` | S3 object `Key` (never store image buffers in MongoDB) |
| `assetFolderId` | `String` | No | No | `randomUUID()` | S3 folder prefix helper for clean folder replacement/deletion |
| `parentId` | `Types.ObjectId` (ref: `Category`) | No | No | `null` | Supports hierarchical parent/child categories |
| `brands` | `Types.ObjectId[]` (ref: `Brand`) | No | No | `[]` | Optional denormalized list of brands associated with this category |
| `createdBy` | `Types.ObjectId` (ref: `User`) | Yes | No | — | Admin user who created the category |
| `updatedBy` | `Types.ObjectId` (ref: `User`) | No | No | `undefined` | Admin user who last updated the category |
| `status` | `Number` (`CatalogStatusEnum`) | Yes | No | `ACTIVE` | Supports active, archived/hidden, and soft-deleted states |
| `deletedAt` | `Date` | No | No | `undefined` | Set when soft-deleted (`status = DELETED`) |
| `createdAt` | `Date` | Auto | No | — | Managed by Mongoose `timestamps: true` |
| `updatedAt` | `Date` | Auto | No | — | Managed by Mongoose `timestamps: true` |

**Virtuals:**
- `subcategories`: reverse populate where `localField: '_id'`, `foreignField: 'parentId'`, `ref: 'Category'`.

**Indexes:**
- `{ slug: 1 }` — unique
- `{ name: 1 }` — unique with `collation: { locale: 'en', strength: 2 }` (case-insensitive) **or** partial unique index `{ name: 1 }, { unique: true, partialFilterExpression: { status: { $ne: CatalogStatusEnum.DELETED } } }` so soft-deleted names can be reused if business rules allow
- `{ parentId: 1, status: 1 }` — fast child-category listing
- `{ status: 1, createdAt: -1 }` — paginated admin/public listings

### 1.2 Brand Schema (`Brand`)

| Field | Type | Required | Unique | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| `_id` | `Types.ObjectId` | Auto | Yes | Generated | Primary key |
| `name` | `String` | Yes | Yes (partial/active) | — | Trimmed, `minLength: 2`, `maxLength: 50` |
| `slug` | `String` | Yes | Yes | Derived from `name` | Lowercase URL-friendly identifier |
| `slogan` | `String` | No | No | `undefined` | Trimmed, `maxLength: 100` |
| `description` | `String` | No | No | `undefined` | Trimmed, `maxLength: 500` |
| `image` | `String` | No | No | `undefined` | Brand logo S3 object `Key` |
| `assetFolderId` | `String` | No | No | `randomUUID()` | S3 folder prefix |
| `createdBy` | `Types.ObjectId` (ref: `User`) | Yes | No | — | Admin user who created the brand |
| `updatedBy` | `Types.ObjectId` (ref: `User`) | No | No | `undefined` | Admin user who last updated the brand |
| `status` | `Number` (`CatalogStatusEnum`) | Yes | No | `ACTIVE` | Supports active, archived, and soft-deleted |
| `deletedAt` | `Date` | No | No | `undefined` | Set when soft-deleted |
| `createdAt` | `Date` | Auto | No | — | Managed by Mongoose `timestamps: true` |
| `updatedAt` | `Date` | Auto | No | — | Managed by Mongoose `timestamps: true` |

**Indexes:**
- `{ slug: 1 }` — unique
- `{ name: 1 }` — unique (partial filter excluding `DELETED`, or strict unique)
- `{ status: 1, createdAt: -1 }` — paginated listings
- Text index `{ name: 'text', slogan: 'text' }` (optional, or regex search consistent with small-to-medium catalogs)

### 1.3 Entity Relationships

```mermaid
erDiagram
    USER ||--o{ CATEGORY : "creates/updates"
    USER ||--o{ BRAND : "creates/updates"
    CATEGORY ||--o{ CATEGORY : "parentId (subcategories)"
    CATEGORY }o--o{ BRAND : "associated brands"
    CATEGORY ||--o{ PRODUCT : "contains"
    BRAND ||--o{ PRODUCT : "manufactures"
```

- **Category ↔ Category:** Self-referencing `parentId` enables root categories (`parentId: null`) and nested subcategories.
- **Category ↔ Product:** Each `Product` references `categoryId: Types.ObjectId` (required).
- **Brand ↔ Product:** Each `Product` references `brandId: Types.ObjectId` (required).
- **Category ↔ Brand:** Optional `brands: Types.ObjectId[]` on `Category` for quick storefront filtering (e.g., "brands available in Electronics"); alternatively derived via aggregation on `Product`.

---

## 2. Endpoints & Roles

Use the existing `@Auth()` decorator from `src/common/decorators/auth.decorator.ts`. Public read routes require no authentication and always filter to `status: CatalogStatusEnum.ACTIVE`.

### 2.1 Category Endpoints (`/category`)

| Method | Route | Purpose | Auth | Role | Request Params / Body |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/category` | Create a new category (optional image upload) | Required | `ADMIN` | `multipart/form-data`: `CreateCategoryDto` + optional `attachment` file |
| `GET` | `/category` | List categories with pagination, sorting, search & filtering | Public | Any | Query: `QueryCategoryDto` (`page`, `limit`, `sort`, `search`, `parentId`, `status`*) |
| `GET` | `/category/:idOrSlug` | Get single category by ObjectId or slug (optional populate subcategories/brands) | Public | Any | Param: `idOrSlug` |
| `PATCH` | `/category/:id` | Update category fields (and optional parent reassignment) | Required | `ADMIN` | Param: `id` (ObjectId), Body: `UpdateCategoryDto` |
| `PATCH` | `/category/:id/image` | Upload/replace category image on S3 | Required | `ADMIN` | Param: `id`, `multipart/form-data`: `attachment` |
| `PATCH` | `/category/:id/archive` | Freeze/archive a category (hide from storefront without deleting) | Required | `ADMIN` | Param: `id` |
| `PATCH` | `/category/:id/restore` | Restore an archived or soft-deleted category | Required | `ADMIN` | Param: `id` |
| `DELETE` | `/category/:id` | Soft-delete category (`status = DELETED`) | Required | `ADMIN` | Param: `id` |
| `DELETE` | `/category/:id/hard` | Permanently delete a previously soft-deleted category with no products/children | Required | `ADMIN` | Param: `id` |
| `GET` | `/category/:id/subcategories` | List direct child categories of a parent category | Public | Any | Param: `id`, Query: pagination |

*\*Note:* Filtering by `status` (e.g., `ARCHIVE`, `DELETED`) should only be honored on an admin-authenticated endpoint (e.g., `GET /category/admin/all`) to avoid exposing hidden/deleted categories publicly.

### 2.2 Brand Endpoints (`/brand`)

| Method | Route | Purpose | Auth | Role | Request Params / Body |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/brand` | Create a new brand (optional logo upload) | Required | `ADMIN` | `multipart/form-data`: `CreateBrandDto` + optional `attachment` file |
| `GET` | `/brand` | List brands with pagination, sorting & search | Public | Any | Query: `QueryBrandDto` (`page`, `limit`, `sort`, `search`) |
| `GET` | `/brand/admin/all` | List all brands including archived/deleted | Required | `ADMIN` | Query: `QueryBrandDto` + `status` |
| `GET` | `/brand/:idOrSlug` | Get single brand by ObjectId or slug | Public | Any | Param: `idOrSlug` |
| `PATCH` | `/brand/:id` | Update brand details | Required | `ADMIN` | Param: `id`, Body: `UpdateBrandDto` |
| `PATCH` | `/brand/:id/image` | Upload/replace brand logo on S3 | Required | `ADMIN` | Param: `id`, `multipart/form-data`: `attachment` |
| `PATCH` | `/brand/:id/archive` | Archive/hide a brand | Required | `ADMIN` | Param: `id` |
| `PATCH` | `/brand/:id/restore` | Restore an archived or soft-deleted brand | Required | `ADMIN` | Param: `id` |
| `DELETE` | `/brand/:id` | Soft-delete brand (`status = DELETED`) | Required | `ADMIN` | Param: `id` |
| `DELETE` | `/brand/:id/hard` | Permanently delete a soft-deleted brand with no products | Required | `ADMIN` | Param: `id` |

### 2.3 Permission Matrix

| Action | Public / Guest | `USER` | `ADMIN` |
| --- | --- | --- | --- |
| View active categories & brands | Allowed | Allowed | Allowed |
| View archived / deleted records | Denied (404) | Denied (403) | Allowed |
| Create / Update / Upload Image | Denied (401) | Denied (403) | Allowed |
| Archive / Restore / Soft Delete / Hard Delete | Denied (401) | Denied (403) | Allowed |

---

## 3. DTOs & Validation

Follow the project's `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` and `class-validator` / `class-transformer` conventions. Reuse `PartialType` from `@nestjs/mapped-types` for update DTOs.

### 3.1 Shared Query DTO (`PaginationQueryDto` in `src/common/dto/query.dto.ts`)
- `page?: number` — `@Type(() => Number)`, `@IsInt()`, `@Min(1)`, default `1`
- `limit?: number` — `@Type(() => Number)`, `@IsInt()`, `@Min(1)`, `@Max(100)`, default `10`
- `search?: string` — `@IsString()`, `@IsOptional()`, trimmed, `@MaxLength(100)`
- `sort?: string` — `@IsString()`, `@IsOptional()`, allowlisted values (e.g. `name`, `-name`, `createdAt`, `-createdAt`) via `@IsIn(...)` to prevent arbitrary field sorting

### 3.2 Category DTOs (`src/modules/category/dto/`)
- **`CreateCategoryDto`**:
  - `name: string` — `@IsString()`, `@IsNotEmpty()`, `@Transform(({ value }) => value?.trim())`, `@Length(2, 50)`
  - `slug?: string` — `@IsOptional()`, `@IsString()`, `@Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)` (lowercase alphanumeric kebab-case; auto-generated from `name` if omitted)
  - `description?: string` — `@IsOptional()`, `@IsString()`, `@MaxLength(500)`
  - `parentId?: string` — `@IsOptional()`, `@IsMongoId()`
  - `brands?: string[]` — `@IsOptional()`, `@IsArray()`, `@IsMongoId({ each: true })`
- **`UpdateCategoryDto`**:
  - Extends `PartialType(CreateCategoryDto)`
  - All fields optional; rejects protected fields (`_id`, `createdBy`, `status`, `deletedAt`, `image`) via `forbidNonWhitelisted: true`.
- **`QueryCategoryDto`**:
  - Extends `PaginationQueryDto`
  - `parentId?: string` — `@IsOptional()`, `@IsMongoId()` (or `'null'` for root categories)
  - `brandId?: string` — `@IsOptional()`, `@IsMongoId()`
  - `status?: CatalogStatusEnum` — `@IsOptional()`, `@IsEnum(CatalogStatusEnum)` (admin endpoint only)

### 3.3 Brand DTOs (`src/modules/brand/dto/`)
- **`CreateBrandDto`**:
  - `name: string` — `@IsString()`, `@IsNotEmpty()`, `@Transform(({ value }) => value?.trim())`, `@Length(2, 50)`
  - `slug?: string` — `@IsOptional()`, `@IsString()`, `@Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)`
  - `slogan?: string` — `@IsOptional()`, `@IsString()`, `@MaxLength(100)`
  - `description?: string` — `@IsOptional()`, `@IsString()`, `@MaxLength(500)`
- **`UpdateBrandDto`**:
  - Extends `PartialType(CreateBrandDto)`
- **`QueryBrandDto`**:
  - Extends `PaginationQueryDto`
  - `status?: CatalogStatusEnum` — `@IsOptional()`, `@IsEnum(CatalogStatusEnum)` (admin endpoint only)

---

## 4. Business Logic & Edge Cases

| Scenario | Expected Behavior | HTTP Status |
| --- | --- | --- |
| **Duplicate category name** | Check case-insensitively before insert/update (and handle MongoDB `11000` error as fallback). Reject duplicate active names. | `409 Conflict` |
| **Duplicate brand name** | Same case-insensitive check + `11000` error handling. | `409 Conflict` |
| **Duplicate slug** | Slugify `name` (or validate provided `slug`). If slug already exists on another record, reject with clear error (or append suffix only if business logic explicitly asks for auto-disambiguation). | `409 Conflict` |
| **Products associated with category** | Track relationship via `Product.categoryId`. Query product count before delete operations. | — |
| **Products associated with brand** | Track relationship via `Product.brandId`. Query product count before delete operations. | — |
| **Deleting category containing products** | Block soft/hard deletion if active products exist under that category (require reassigning or archiving products first). | `409 Conflict` |
| **Deleting category with child categories** | Block deletion if active child categories reference it as `parentId`. | `409 Conflict` |
| **Deleting brand with associated products** | Block soft/hard deletion if active products reference that brand. | `409 Conflict` |
| **Parent/child restrictions** | 1. `parentId` must exist and be `ACTIVE`.<br>2. Prevent self-parenting (`parentId === category._id`).<br>3. Prevent circular hierarchies (walking ancestor chain on update).<br>4. Optionally enforce max depth (e.g., 2–3 levels). | `400 Bad Request` / `404 Not Found` |
| **Invalid or missing IDs** | Validate `ObjectId` format before querying MongoDB (`Types.ObjectId.isValid`). Return `400` for malformed IDs, `404` when not found. | `400 Bad Request` / `404 Not Found` |
| **Soft-deleted categories & brands** | Excluded automatically by `pre(['find', 'findOne', 'countDocuments'])` unless `paranoid: false` is explicitly passed by admin operations (restore/hard delete). | `404 Not Found` on public routes |
| **Image upload failure / replacement** | Upload to S3 via `CloudService` using `MulterInterceptor` + `fileValidation.image` + size limit. If DB write fails, delete newly uploaded S3 key immediately. After DB update succeeds, delete the old S3 key safely (log errors, do not fail the response). | `400` / `500` |
| **Pagination & filtering** | Reuse `DatabaseRepository.paginate()`. Clamp `limit` to `[1, 100]`, default `page=1`, `limit=10`. Return `{ count, limit, pages, currentPage, docs }`. | `200 OK` |
| **Search behavior** | Escape regex metacharacters from user `search` input before building case-insensitive `$regex` to avoid ReDoS/injection. Match against `name` (and `slogan`/`slug` where useful). | `200 OK` |
| **Data consistency** | Validate all referenced `brand` IDs exist when setting `category.brands`. Use MongoDB transactions (if replica set enabled) when performing cascading updates or hard deletes alongside S3 cleanup. | — |

---

## 5. Implementation Architecture

### 5.1 Proposed File Structure

```text
src/
├── common/
│   ├── dto/
│   │   └── query.dto.ts                    # Shared PaginationQueryDto
│   ├── enum/
│   │   └── catalog.enum.ts                 # CatalogStatusEnum (ACTIVE, ARCHIVE, DELETED)
│   ├── interface/
│   │   ├── category.interface.ts           # ICategory
│   │   └── brand.interface.ts              # IBrand
│   └── repository/
│       ├── category.repository.ts          # extends DatabaseRepository<ICategory>
│       └── brand.repository.ts             # extends DatabaseRepository<IBrand>
├── model/
│   ├── category.model.ts                   # Category schema, hooks, CategoryModel
│   └── brand.model.ts                      # Brand schema, hooks, BrandModel
└── modules/
    ├── category/
    │   ├── category.module.ts              # Imports CategoryModel, CloudModule (and BrandModel/repository if validating brands)
    │   ├── category.controller.ts          # REST endpoints with @Auth, @Roles, MulterInterceptor
    │   ├── category.service.ts             # Business logic, hierarchy checks, S3 lifecycle
    │   └── dto/
    │       ├── create-category.dto.ts
    │       ├── update-category.dto.ts
    │       └── query-category.dto.ts
    └── brand/
        ├── brand.module.ts                 # Imports BrandModel, CloudModule
        ├── brand.controller.ts             # REST endpoints with @Auth, @Roles, MulterInterceptor
        ├── brand.service.ts                # Business logic, duplicate checks, S3 lifecycle
        └── dto/
            ├── create-brand.dto.ts
            ├── update-brand.dto.ts
            └── query-brand.dto.ts
```

### 5.2 Module Relationships & Exports
- **`BrandModule`**: imports `BrandModel`, `CloudModule`; provides & exports `BrandRepository` and `BrandService` (so `CategoryModule` and `ProductModule` can validate brand references).
- **`CategoryModule`**: imports `CategoryModel`, `BrandModule`, `CloudModule`; provides & exports `CategoryRepository` and `CategoryService` (so `ProductModule` can validate category references).
- **`ProductModule`** (future): imports `CategoryModule` and `BrandModule` (avoid circular dependency: if `CategoryService`/`BrandService` need to check product counts on delete, either inject `ProductRepository` via `forwardRef` or check via a lightweight shared `CatalogReferenceService` / Mongoose model injection).
- **`SharedAuthModule`** (`@Global()`): already exports `TokenService`, `CacheService`, `UserRepository`, `SecurityModule`, so guards and `@Auth()` work in both modules with no extra imports.

### 5.3 Reuse of Existing Infrastructure
- **Guards & Decorators:** `@Auth(RoleEnum.ADMIN)`, `@User('_id')`
- **Repository:** `DatabaseRepository<T>` (`createOne`, `findOne`, `findById`, `paginate`, `findOneAndUpdate`, `countDocuments`)
- **Uploads:** `FileInterceptor('attachment', localFileUpload({ maxFileSize: 5, storageApproach: StorageApproachEnum.MEMORY }))` + `MulterInterceptor({ validation: fileValidation.image })` + `CloudService`
- **Validation:** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`

### 5.4 Mongoose Hooks
- **`pre('save')`**: generate `slug` from `name` whenever `name` is modified and `slug` isn't explicitly customized.
- **`pre(['find', 'findOne', 'countDocuments'])`**: exclude `status: DELETED` (and `ARCHIVE` on public queries) unless `paranoid: false` or an explicit `status` filter is supplied.
- **`pre(['updateOne', 'updateMany', 'findOneAndUpdate'])`**: update `slug` if `name` changes; set `deletedAt = new Date()` when transitioning to `DELETED`; apply `paranoid` filter unless opted out.
- **`pre('aggregate')`**: prepend `$match` excluding deleted documents unless `options.paranoid === false` or the pipeline already filters `status`.
- **`pre(['deleteOne', 'deleteMany', 'findOneAndDelete'])`**: block accidental hard delete unless `_force: true` is passed on the query.

---

## 6. Implementation Order

1. **Shared Foundations**
   - Create `CatalogStatusEnum` (`src/common/enum/catalog.enum.ts`).
   - Create `PaginationQueryDto` (`src/common/dto/query.dto.ts`).
   - Create a slug helper utility (e.g. `src/common/utils/slug.ts`) if not adding a package.
2. **Brand Module** (no dependencies on Category or Product)
   - Create `IBrand` interface, `Brand` schema + hooks + indexes (`brand.model.ts`), `BrandRepository`.
   - Create Brand DTOs (`CreateBrandDto`, `UpdateBrandDto`, `QueryBrandDto`).
   - Implement `BrandService` (CRUD, S3 logo upload/replace/cleanup, archive/restore/soft-delete, duplicate/slug checks).
   - Implement `BrandController` with `@Auth(RoleEnum.ADMIN)` protection for mutations.
   - Register `BrandModule` in `AppModule`.
3. **Category Module** (depends on Brand for optional `brands[]` validation)
   - Create `ICategory` interface, `Category` schema + hooks + indexes (`category.model.ts`), `CategoryRepository`.
   - Create Category DTOs (`CreateCategoryDto`, `UpdateCategoryDto`, `QueryCategoryDto`).
   - Implement `CategoryService` (CRUD, parent/child validation & cycle prevention, optional `brands` verification, S3 image lifecycle, archive/restore/soft-delete).
   - Implement `CategoryController`.
   - Ensure `CategoryModule` is wired in `AppModule` (already imported as scaffold).
4. **Product Module Integration** (depends on both Category and Brand)
   - Add `categoryId` and `brandId` references to the `Product` schema and validate existence on product create/update.
   - Wire deletion guard checks in `CategoryService` and `BrandService` to prevent deleting categories or brands that still have active products.
5. **Verification & Tests**
   - Unit tests for slug generation, duplicate handling, cycle detection, and S3 failure cleanup.
   - Integration tests verifying `401` (unauthenticated), `403` (`USER` role on admin routes), `409` (duplicates/protected deletes), and `paranoid: false` admin restore behavior.
