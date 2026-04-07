# Notification System Summary

## Overview

The application has TWO separate notification systems:

1. **System Notifications** - General admin-managed notifications sent to users
2. **Forum Notifications** - User activity-based notifications (likes, comments, replies, job applications)

---

## 1. System Notifications

### Database Model

**File**: [lib/models/notification.ts](lib/models/notification.ts)

```typescript
interface INotification extends Document {
  title: string;
  content: string;
  link?: string | null;
  isRead?: boolean;
  recipientIds?: string[] | "all"; // 'all' for broadcast, or array of user IDs
  createdAt: Date;
  updatedAt: Date;
}
```

**Features**:

- Stored in MongoDB
- Supports both broadcast (send to all) and targeted notifications
- Validates title (max 100 chars) and content (max 1000 chars)
- Optional link field with URL validation
- Tracks read status per notification

### API Endpoints

**File**: [app/api/notifications/route.ts](app/api/notifications/route.ts)

| Method     | Purpose             | Details                                              |
| ---------- | ------------------- | ---------------------------------------------------- |
| **POST**   | Create notification | Creates new system notification (admin only)         |
| **GET**    | Fetch notifications | Retrieves all notifications (sorted by newest first) |
| **PATCH**  | Mark as read        | Updates `isRead` flag by notification ID             |
| **DELETE** | Delete notification | Removes notification by ID                           |

**Request Example (POST)**:

```json
{
  "title": "Thông báo quan trọng",
  "content": "Nội dung của thông báo...",
  "link": "https://example.com",
  "sendToAll": true,
  "recipientIds": []
}
```

### Admin Management Page

**File**: [app/admin/notifyMMO/page.tsx](app/admin/notifyMMO/page.tsx)

Features:

- Create new system notifications
- Edit existing notifications
- Delete notifications
- Uses `/api/admin/notify-mmo` endpoint

---

## 2. Forum Notifications

### Database Collection

**Firestore Collection**: `forumNotifications`

**Document Structure**:

```typescript
{
  recipientUid: string;        // Recipient user ID
  type: 'post_like' | 'post_comment' | 'comment_reply' | 'comment_like' | 'job_application' | 'job_deleted' | 'post_deleted' | 'system' | 'unknown';
  actorUid: string;            // User who triggered the notification
  actorName: string;
  actorAvatar?: string | null;
  postId?: string;
  commentId?: string;
  postTitle?: string;
  jobId?: string;
  jobTitle?: string;
  message: string;
  isRead: boolean;
  createdAt: Timestamp;
  readAt?: Timestamp;
}
```

### API Endpoints

**File**: [app/api/forum/notifications/route.ts](app/api/forum/notifications/route.ts)

| Method    | Purpose             | Details                                                 |
| --------- | ------------------- | ------------------------------------------------------- |
| **GET**   | Fetch notifications | Get user's forum notifications (requires Firebase auth) |
| **PATCH** | Mark as read        | Can mark single or all notifications as read            |

**Authentication**: Requires Bearer token (Firebase ID token)

**Query Parameters**:

- `limit`: Number of notifications (max 100, default 50)

**Request Example (PATCH - single)**:

```json
{
  "id": "notification-doc-id"
}
```

**Request Example (PATCH - all)**:

```json
{
  "markAllAsRead": true
}
```

### Notification Creation Points

Forum notifications are created in these API routes:

1. **[app/api/forum/comments/route.ts](app/api/forum/comments/route.ts)**
   - Creates `post_comment` notification when someone comments on a post
   - Creates `comment_reply` notification when someone replies to a comment

2. **[app/api/forum/comment-like/route.ts](app/api/forum/comment-like/route.ts)**
   - Creates `comment_like` notification when someone likes a comment

3. **[app/api/applications/route.ts](app/api/applications/route.ts)**
   - Creates `job_application` notification when someone applies for a job

4. **[app/api/jobs/[id]/route.ts](app/api/jobs/[id]/route.ts)**
   - Creates `job_deleted` notification when a job is deleted

---

## 3. User Interface Components

### Bell Icon / Notification Center

**File**: [app/BellMMO/page.tsx](app/BellMMO/page.tsx)

**Features**:

- Displays both system and forum notifications
- Shows time-ago format (e.g., "2 phút", "1 giờ", "14:30 25/04/2026")
- Color-coded avatars for forum notifications (5 gradient options)
- Tabs for "All" and "Unread" notifications
- Mark individual notifications as read
- Mark all notifications as read
- Click notification to navigate to related content (forum post, job)
- Real-time unread badge updates

### Header Components with Bell Icon

1. **[app/components/ui/forum/HeaderMMO.tsx](app/components/ui/forum/HeaderMMO.tsx)**
   - Shows bell icon with unread count badge
   - Polls for new notifications every 10 seconds
   - Fetches both forum and system notifications
   - Updates on window focus
   - Listens to `bellNotificationRead` event

2. **[app/components/layout/Header.tsx](app/components/layout/Header.tsx)**
   - Similar notification badge functionality for main header
   - Links to `/BellMMO` page

### Banner Notification Component

**File**: [app/components/ui/sanphamso/Notification.tsx](app/components/ui/sanphamso/Notification.tsx)

**Features**:

- Scrolling marquee banner with MMO notifications
- Fetches from `/api/admin/notify-mmo` endpoint
- Red gradient background with icon
- Auto-scrolling with pause on hover
- Shows "Tin mới" (New News) label

### NotifyMMO Admin API

**File**: [app/api/admin/notify-mmo/route.ts](app/api/admin/notify-mmo/route.ts)

**Purpose**: Manage simple banner notifications (separate from the main notification system)

| Method     | Purpose                                              |
| ---------- | ---------------------------------------------------- |
| **GET**    | Fetch all banner notifications                       |
| **POST**   | Create new banner notification                       |
| **PUT**    | Update banner notification (with `?id=` query param) |
| **DELETE** | Delete banner notification (with `?id=` query param) |

---

## 4. Associated Folders & Files

### Components

- [app/components/ui/forum/HeaderMMO.tsx](app/components/ui/forum/HeaderMMO.tsx) - Forum header with notification badge
- [app/components/ui/forum/NotifiMMO.tsx](app/components/ui/forum/NotifiMMO.tsx) - (appears referenced, but might be empty)
- [app/components/ui/sanphamso/Notification.tsx](app/components/ui/sanphamso/Notification.tsx) - Banner notification
- [app/components/ui/lucky/notification.tsx](app/components/ui/lucky/notification.tsx) - Lucky draw notification (content unknown)
- [app/components/layout/Header.tsx](app/components/layout/Header.tsx) - Main header with notification badge

### Pages and Routes

- [app/BellMMO/page.tsx](app/BellMMO/page.tsx) - Main notification center page
- [app/admin/notifyMMO/page.tsx](app/admin/notifyMMO/page.tsx) - Admin page to manage banner notifications

### API Routes

- [app/api/notifications/route.ts](app/api/notifications/route.ts) - System notifications CRUD
- [app/api/admin/notify-mmo/route.ts](app/api/admin/notify-mmo/route.ts) - Banner notifications CRUD
- [app/api/forum/notifications/route.ts](app/api/forum/notifications/route.ts) - Forum notifications retrieval and mark as read
- [app/api/forum/comments/route.ts](app/api/forum/comments/route.ts) - Creates notifications on comment activity
- [app/api/forum/comment-like/route.ts](app/api/forum/comment-like/route.ts) - Creates notifications on like activity
- [app/api/applications/route.ts](app/api/applications/route.ts) - Creates job application notifications
- [app/api/jobs/[id]/route.ts](app/api/jobs/[id]/route.ts) - Creates job deletion notifications

### Libraries

- [lib/models/notification.ts](lib/models/notification.ts) - MongoDB notification schema
- [lib/firebase.ts](lib/firebase.ts) - Firebase client initialization
- [lib/firebaseAdmin.ts](lib/firebaseAdmin.ts) - Firebase admin initialization
- [lib/mongodb.ts](lib/mongodb.ts) - MongoDB connection

---

## 5. Notification Flow

### System Notification Flow

```
Admin creates notification
    ↓
POST /api/notifications
    ↓
Stored in MongoDB
    ↓
User sees in BellMMO page
    ↓
UserFetches GET /api/notifications
    ↓
Badge updates in header
    ↓
User clicks notification
    ↓
PATCH /api/notifications?id=... to mark as read
```

### Forum Notification Flow

```
User action (comment, like, apply for job)
    ↓
API route creates notification in Firestore
    ↓
Notification stored with recipientUid
    ↓
Header polls GET /api/forum/notifications
    ↓
Badge count updates every 10 seconds
    ↓
User navigates to /BellMMO
    ↓
Fetches all notifications (both system and forum)
    ↓
User clicks notification
    ↓
PATCH /api/forum/notifications to mark as read
    ↓
Navigates to post/job
```

---

## 6. Key Features & Behaviors

### Real-time Updates

- Polling interval: **10 seconds** for forum notifications
- Polling interval: **30 seconds** for unread messages
- **Event-based updates**: `bellNotificationRead` event triggers immediate refresh
- **Focus event**: Refetches when window regains focus

### Notification Targeting

- **System notifications**: Can be broadcast (send to all) or targeted to specific users
- **Forum notifications**: Always tied to specific user activities

### Read Status Management

- **System notifications**: Per-notification `isRead` flag
- **Forum notifications**: Per-notification `isRead` flag + `readAt` timestamp

### Unread Badge Logic (HeaderMMO)

```typescript
// Forum unread: count notifications with isRead === false
// System unread:
//   1. Check isRead === false
//   2. Check recipientIds === 'all' OR user.uid in recipientIds array
```

---

## 7. Missing/Potential Issues

### Potential Improvements

1. **No push notifications** - Currently only in-app polling
2. **No real-time WebSocket** - Uses polling instead of real-time updates
3. **No notification preferences** - Users can't customize notification settings
4. **Admin interface incomplete** - No UI to send system notifications (only API)
5. **Message counting** - Relies on separate `/api/messages/unread` endpoint
6. **Lucky draw notifications** - Component exists but implementation unclear

### Database Considerations

- System notifications: MongoDB
- Forum notifications: Firestore
- _Different storage systems for different notification types_

---

## 8. External Dependencies

- **Firebase**: Authentication and Firestore
- **MongoDB**: System notifications storage
- **Lucide React**: `Bell` icon component
- **Next.js**: Framework and API routes
