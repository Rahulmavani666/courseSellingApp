# courseSellingApp

An early-stage backend for a course-selling application, built with Express and TypeScript.

## Run locally

Set these values in `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/courseSellingApp
API_PORT=4000
JWT_SECRET_FOR_USERS=replace-with-a-long-random-user-secret
JWT_SECRET_FOR_ADMIN=replace-with-a-different-long-random-admin-secret
```

Use different, strong random values for the two JWT secrets. Keep `backend/.env` private; do not commit it.

```bash
cd backend
npm install
npm run dev
```

The app connects to MongoDB before listening at `http://localhost:4000` by default. If the URI is missing or the database is unreachable, startup fails instead of starting without a database.

For a production-style run, build the TypeScript files and start the compiled entry point:

```bash
npm run build
npm start
```

## Run with Docker

Install and start Docker Desktop, then make sure `backend/.env` contains the user and admin JWT secrets. Compose starts the backend and a local MongoDB replica set; it overrides `MONGODB_URI` inside the container, so the URI in `backend/.env` is not used by this Docker setup.

From the repository root, build the backend image and start both containers:

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

The API is available at `http://localhost:4000`. For a quick check, open `http://localhost:4000/api/v1/course/preview` or call it with:

```bash
curl http://localhost:4000/api/v1/course/preview
```

Stop the containers while keeping the MongoDB data with:

```bash
docker compose down
```

MongoDB data is stored in the `mongo_data` Docker volume and survives `docker compose down`. `docker compose down -v` also deletes that volume and its data.

## Routes

| Method | Path | Current behavior |
| --- | --- | --- |
| POST | `/api/v1/users/signup` | Creates a user account |
| POST | `/api/v1/users/signin` | Verifies credentials and returns a user JWT |
| GET | `/api/v1/users/purchased/courses` | Lists this user's completed purchases with course details |
| POST | `/api/v1/course/purchase` | Creates a pending purchase for a published course |
| GET | `/api/v1/course/preview` | Public list of published courses |
| GET | `/api/v1/course/:courseId/content` | Returns course content to a user with a completed purchase |
| POST | `/api/v1/admin/signup` | Creates an admin account |
| POST | `/api/v1/admin/login` | Verifies credentials and returns an admin JWT |
| POST | `/api/v1/admin/courses` | Creates a course for the authenticated admin |
| DELETE | `/api/v1/admin/courses/:courseId` | Deletes the course, lessons, and related purchases |
| GET | `/api/v1/admin/courses/:courseId/content` | Lists lessons for an admin-owned course |
| POST | `/api/v1/admin/courses/:courseId/content` | Adds a lesson to an admin-owned course |
| PUT | `/api/v1/admin/courses/:courseId/content/:contentId` | Updates a lesson in an admin-owned course |

Sign-in returns a JWT. Send it in the `Authorization: Bearer <token>` header for protected user and admin routes. User and admin tokens use separate secrets and role claims. Admin signup is currently public to support initial setup; restrict it before production.

Course access requires a `Purchase` with status `completed` for the authenticated user. The purchase endpoint currently creates pending records; a payment provider or trusted payment-confirmation flow must mark a purchase completed before course content is available.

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

The user purchase, purchased-courses, and course-preview routes are still placeholders. Deleting a course permanently deletes its lessons and purchase records. Use the admin endpoints only with trusted accounts.
