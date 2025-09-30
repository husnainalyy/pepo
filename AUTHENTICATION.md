# Authentication System

This document explains the authentication system implemented in the Pepo Product Research application.

## Overview

The application uses a JWT-based authentication system with the following features:

- User registration with name, email, and password
- User login
- Session management via HTTP-only cookies
- Protected API routes
- User search history tracking

## Architecture

### Models

#### User Model (`src/models/User.ts`)

- **Fields:**
  - `name`: User's full name
  - `email`: Unique email address (indexed)
  - `password`: Hashed password (not returned by default)
  - `createdAt`: Timestamp
  - `updatedAt`: Timestamp

#### SearchHistory Model (`src/models/SearchHistory.ts`)

- **Fields:**
  - `query`: Search query string
  - `results`: Array of Product IDs
  - `totalResults`: Number of results found
  - `searchTime`: Time taken to complete search (ms)
  - `userId`: Reference to the user who performed the search
  - `createdAt`: Timestamp

### Authentication Flow

#### Signup

1. User submits name, email, and password
2. Password is hashed using bcryptjs (10 salt rounds)
3. User document is created in MongoDB
4. JWT token is generated and set as HTTP-only cookie
5. User is automatically logged in

#### Login

1. User submits email and password
2. User is found in database (password field included)
3. Password is verified using bcryptjs
4. JWT token is generated and set as HTTP-only cookie
5. User data is returned (excluding password)

#### Logout

1. User clicks logout button
2. HTTP-only cookie is deleted
3. User is redirected to login page

### API Routes

#### Authentication Endpoints

- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login existing user
- `POST /api/auth/logout` - Logout current user
- `GET /api/auth/me` - Get current authenticated user

#### Protected Endpoints

- `POST /api/products/search-stream` - Search products (requires authentication)
- `GET /api/user/search-history` - Get user's search history (requires authentication)

### Security Features

1. **Password Hashing:** All passwords are hashed using bcryptjs before storage
2. **HTTP-Only Cookies:** JWT tokens are stored in HTTP-only cookies to prevent XSS attacks
3. **Secure Cookies:** Cookies are set to secure in production environments
4. **Token Expiration:** JWT tokens expire after 7 days
5. **Password Validation:** Minimum 6 characters required
6. **Email Validation:** Email format is validated using regex

### JWT Implementation

The application uses the `jose` library for JWT operations (compatible with Next.js Edge Runtime):

```typescript
// Token Structure
{
  userId: string,
  email: string,
  name: string,
  iat: number, // issued at
  exp: number  // expiration (7 days)
}
```

### User Experience

1. **Landing Page:** Shows authentication form (login/signup toggle)
2. **After Login:** User sees the main product search interface
3. **Header:** Displays user's name and logout button
4. **Search History:** All searches are automatically saved and linked to the user
5. **Session Persistence:** Users remain logged in for 7 days

## Environment Variables

Make sure to set the following environment variable in your `.env.local`:

```
JWT_SECRET=your-secure-random-secret-key-here
MONGODB_URI=your-mongodb-connection-string
```

**Important:** Change the JWT_SECRET in production to a secure random string.

## Usage

### Accessing Protected Routes

All search functionality requires authentication. The frontend automatically:

- Checks authentication status on page load
- Shows login form if not authenticated
- Includes authentication cookie in all requests
- Handles logout and redirects appropriately

### Checking Authentication in API Routes

```typescript
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  // User is authenticated, proceed with logic
  console.log(`Request from user: ${user.email}`);
}
```

## Future Enhancements

Potential improvements to consider:

- Password reset functionality
- Email verification
- OAuth integration (Google, GitHub, etc.)
- Two-factor authentication
- User profile management
- Search history management (delete, export)
- Rate limiting per user
- Account deletion
