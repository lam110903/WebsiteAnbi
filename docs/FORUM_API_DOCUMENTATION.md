# Forum Posts Database & API Documentation

## Overview

This document outlines the database schema, API endpoints, and integration for the forum posts system using Firebase Firestore and Cloudinary for image storage.

## Database Schema

### Firestore Collection: `forumPosts`

```typescript
{
  id: string;                      // Document ID (auto-generated)
  title: string;                   // Post title (max 200 chars)
  content: string;                 // Sanitized HTML content
  category: string;                // Post category
  prefix: string;                  // Post prefix/tag
  imageUrls: string[];             // Cloudinary image URLs (max 3)
  authorUid: string;               // Firebase user UID
  authorName: string;              // User display name
  authorAvatar: string | null;     // User avatar URL
  authorEmail: string;             // User email
  createdAt: Timestamp;            // Creation timestamp
  updatedAt: Timestamp;            // Last update timestamp
  likes: number;                   // Like count
  likedBy: string[];               // Array of user UIDs who liked
  commentCount: number;            // Number of comments
  status: 'published';             // Post status
  views: number;                   // View count
}
```

## API Endpoints

### Base URL

```
/api/forum/posts
/api/forum/upload-images
```

### 1. GET /api/forum/posts

**Retrieve forum posts with optional filtering**

**Query Parameters:**

- `category` (string, optional): Filter by category ('all' for no filter)
- `limit` (number, default: 20, max: 100): Number of posts to fetch
- `offset` (number, default: 0): Pagination offset

**Response (200 OK):**

```json
{
  "success": true,
  "data": [
    {
      "id": "post-123",
      "title": "Post Title",
      "content": "<p>HTML content</p>",
      "category": "general",
      "prefix": "share",
      "imageUrls": ["https://cloudinary.url/img1.jpg"],
      "author": {
        "uid": "user-123",
        "name": "John Doe",
        "avatar": "https://..."
      },
      "createdAt": "2024-03-25T10:00:00Z",
      "updatedAt": "2024-03-25T10:00:00Z",
      "likes": 5,
      "commentCount": 2
    }
  ],
  "hasMore": false
}
```

### 2. POST /api/forum/posts

**Create a new forum post**

**Authentication:**

- Required: Bearer token in Authorization header
- Header: `Authorization: Bearer <idToken>`

**Request Body:**

```json
{
  "title": "New Post",
  "content": "<p>Post content with HTML</p>",
  "category": "general",
  "prefix": "share",
  "imageUrls": ["https://cloudinary.url/img1.jpg", "https://..."]
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "data": {
    "id": "post-123",
    "title": "New Post",
    "content": "<p>Content</p>",
    "category": "general",
    "prefix": "share",
    "imageUrls": ["https://..."],
    "authorUid": "user-123",
    "authorName": "John Doe",
    "authorAvatar": "https://...",
    "authorEmail": "john@example.com",
    "createdAt": "2024-03-25T10:00:00Z",
    "updatedAt": "2024-03-25T10:00:00Z",
    "likes": 0,
    "likedBy": [],
    "commentCount": 0,
    "status": "published",
    "views": 0
  }
}
```

**Error Responses:**

- 400: Missing required fields
- 401: Invalid or missing authentication token
- 500: Server error

### 3. PUT /api/forum/posts

**Update an existing forum post**

**Authentication:**

- Required: Bearer token (only author can update)

**Request Body:**

```json
{
  "id": "post-123",
  "title": "Updated Title",
  "content": "<p>Updated content</p>",
  "category": "software",
  "prefix": "knowledge",
  "imageUrls": ["https://..."]
}
```

**Response (200 OK):** Same as POST response

**Error Responses:**

- 403: User does not have permission to update post
- 404: Post not found
- 401: Invalid authentication

### 4. DELETE /api/forum/posts

**Delete a forum post**

**Authentication:**

- Required: Bearer token (only author can delete)

**Query Parameters:**

- `id` (string, required): Post ID to delete

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```

### 5. POST /api/forum/upload-images

**Upload images for forum posts**

**Authentication:**

- Public endpoint (no auth required for MVP)

**Request:**

- Content-Type: `multipart/form-data`
- Form field: `files` (multiple files allowed, max 3)
- Supported formats: JPEG, PNG, GIF, WebP
- Max file size: 5MB per file

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "urls": [
      "https://res.cloudinary.com/cloud/image/upload/...",
      "https://res.cloudinary.com/cloud/image/upload/..."
    ]
  }
}
```

**Error Responses:**

- 400: No files provided or file exceeds size limit
- 500: Upload failed

## Implementation in Components

### ForumPostForm Component

The component now:

1. Uploads images to Cloudinary before creating the post
2. Retrieves user's Firebase ID token
3. Calls `/api/forum/posts` POST endpoint with authentication
4. Displays success/error notifications
5. Updates parent component with new post

**Usage:**

```tsx
<ForumPostForm
  onPostSubmit={handlePostSubmit} // Optional: backward compatibility
  onPostCreated={handlePostCreated} // New: receives created post
  userAvatar={user?.photoURL}
  userName={user?.displayName}
  isAuthenticated={!!user}
/>
```

**Notification States:**

- Success (green): "Bài viết đã được đăng thành công!"
- Error (red): Error message from API
- Loading states: "Đang tải ảnh..." or "Đang gửi..."

### Forum Page Component

The page:

1. Fetches posts from `/api/forum/posts` on mount
2. Handles state management for posts and likes
3. Displays loading state while fetching
4. Adds new posts to the list when created

## Environment Variables Required

```env
# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Firebase (existing)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
FIREBASE_SERVICE_ACCOUNT=your_service_account_json
```

## Database Security Rules

Recommended Firestore security rules:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /forumPosts/{postId} {
      // Anyone can read
      allow read: if true;

      // Only authenticated users can create
      allow create: if request.auth != null;

      // Only author can update
      allow update: if request.auth.uid == resource.data.authorUid;

      // Only author can delete
      allow delete: if request.auth.uid == resource.data.authorUid;
    }
  }
}
```

## Error Handling

All API endpoints return structured error responses:

```json
{
  "error": "Error message",
  "message": "Detailed error information"
}
```

Common errors:

- `Missing or invalid authorization header` (401)
- `Invalid or expired token` (401)
- `Title is required` (400)
- `Content is required` (400)
- `Post not found` (404)
- `You do not have permission to update this post` (403)

## Future Enhancements

1. **Like/Unlike System**: Add endpoints for liking posts
2. **Comment System**: Create nested comments API
3. **Search**: Implement full-text search
4. **Moderation**: Add admin moderation endpoints
5. **Pagination**: Implement cursor-based pagination
6. **Edit History**: Track post edit history
7. **Notifications**: Add real-time notifications for new posts
8. **Image Optimization**: Add image resizing and thumbnail generation

## Testing

### Test Creating a Post

```bash
# 1. Get ID token from Firebase Auth
const idToken = await user.getIdToken();

# 2. Upload images
curl -X POST http://localhost:3000/api/forum/upload-images \
  -F "files=@image1.jpg" \
  -F "files=@image2.jpg"

# 3. Create post
curl -X POST http://localhost:3000/api/forum/posts \
  -H "Authorization: Bearer $ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Post",
    "content": "<p>Test content</p>",
    "category": "general",
    "prefix": "share",
    "imageUrls": ["https://...url1", "https://...url2"]
  }'
```

### Test Fetching Posts

```bash
curl http://localhost:3000/api/forum/posts?category=all&limit=10
```
