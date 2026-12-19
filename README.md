# courseSellingApp

An early-stage backend for a course-selling application, built with Express and TypeScript.

## Run locally

```bash
cd backend
npm install
npx tsx src/index.ts
```

The server listens at `http://localhost:3000`.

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

These routes are scaffolding: authentication, database persistence, and course operations still need implementation. Do not use the admin endpoints in production yet.
