# courseSellingApp

An early-stage backend for a course-selling application, built with Express and TypeScript.

## Run locally

Set `MONGODB_URI` in `backend/.env` to your MongoDB connection string. For a local MongoDB instance, for example:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/courseSellingApp
```

Keep `backend/.env` private; do not commit it.

```bash
cd backend
npm install
npm run dev
```

The app connects to MongoDB before listening at `http://localhost:3000`. If the URI is missing or the database is unreachable, startup fails instead of starting without a database.

For a production-style run, build the TypeScript files and start the compiled entry point:

```bash
npm run build
npm start
```

## Routes

| Method | Path | Current behavior |
| --- | --- | --- |
| POST | `/api/v1/users/signup` | Signup placeholder |
| POST | `/api/v1/users/signin` | Sign-in placeholder |
| GET | `/api/v1/users/purchased/courses` | Purchased-courses placeholder |
| POST | `/api/v1/course/purchase` | Purchase placeholder |
| GET | `/api/v1/course/preview` | Course-preview placeholder |
| POST | `/api/v1/admin/signup` | Not implemented (501) |
| POST | `/api/v1/admin/login` | Not implemented (501) |
| POST | `/api/v1/admin/courses` | Not implemented (501) |
| DELETE | `/api/v1/admin/courses/:courseId` | Not implemented (501) |
| GET | `/api/v1/admin/courses/:courseId/content` | Not implemented (501) |
| POST | `/api/v1/admin/courses/:courseId/content` | Not implemented (501) |
| PATCH | `/api/v1/admin/courses/:courseId/content` | Not implemented (501) |

## Data model

The Mongoose models are in `backend/src/models/`. Each model becomes a MongoDB collection. Fields named `adminId`, `courseId`, and `userId` are MongoDB `ObjectId` references to documents in another collection.

```text
Admin 1 ── many Course
Course 1 ── many CourseContent
User  1 ── many Purchase ── 1 Course
```

- A course's `adminId` points to the admin who created it.
- Each `CourseContent` document is one lesson; its `courseId` points to its course. Lessons are stored separately, not inside the course document. `position` orders lessons and must be unique within a course.
- `Purchase` connects a user to a course. It records the amount and currency at purchase time, plus payment status.

| Model | Main fields |
| --- | --- |
| `Admin` | `name`, unique normalized `email`, `passwordHash` |
| `User` | `name`, unique normalized `email`, `passwordHash` |
| `Course` | `title`, `description`, `imageId`, `priceInMinorUnits`, `currency`, `adminId`, `isPublished` |
| `CourseContent` | `courseId`, `title`, `description`, `content`, optional `videoUrl`, `position` |
| `Purchase` | `userId`, `courseId`, `amountInMinorUnits`, `currency`, `status`, optional `paymentReference` and `paidAt` |

For example, a lesson's `courseId` must match the `_id` of its course. `priceInMinorUnits` and `amountInMinorUnits` are integer amounts in the currency's smallest unit. Admin and user passwords must be stored as hashes; `passwordHash` is excluded from query results by default and omitted from JSON.

All models include `createdAt` and `updatedAt` timestamps. Mongoose references describe the relationships but do not automatically enforce that the referenced documents exist.

These routes are scaffolding. Authentication and route persistence still need implementation. Do not use the admin endpoints in production yet.
