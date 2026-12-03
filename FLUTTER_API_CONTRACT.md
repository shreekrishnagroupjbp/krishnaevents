# Krishna Events — Shared Firebase & Google Drive API Contract (Next.js Web + Flutter Admin App)

This document defines the shared Firestore schema and Next.js REST endpoints used by both the **Krishna Events** web application and the upcoming **Flutter Admin Mobile App**.

---

## 1. Firestore Collections

### `users/{uid}`
- `uid` (string)
- `email` (string)
- `displayName` (string)
- `photoURL` (string)
- `phone` (string)
- `whatsappNumber` (string)
- `city` (string)
- `bioOrGroup` (string — e.g. Kitty Circle name)
- `dietaryPreference` (string: `Pure Veg | Jain | Veg & Non-Veg | No Preference`)
- `emergencyContact` (string)
- `profileCompleted` (boolean)
- `isAdmin` (boolean — **MUST be `true`** in Firestore `users/{uid}` for the user to access the Flutter Admin App)
- `role` (`member | admin`)
- `createdAt` / `updatedAt` (ISO 8601 strings)

### `events/{eventId}`
- `id`, `slug`, `title`, `subtitle`
- `category` (`Kitty Party | Picnic | Festive Celebration | Brunch & Games | Family Gathering`)
- `description`, `highlights` (string[])
- `date` (`YYYY-MM-DD`), `time` (`"12:00 PM – 4:00 PM"`), `isDaytimeOutdoor` (boolean)
- `venueName`, `venueAddress`, `city`
- `coverImageUrl` (e.g., `/api/drive/file/<fileId>` or Google Drive URL)
- `images` (string[] — additional event gallery images)
- `price` (number, INR; `0` = free)
- `upiId`, `upiName`, `paymentQrImageUrl`
- `capacity`, `bookedSeats`, `requiresApproval` (boolean), `dressCode`
- `status` (`upcoming | ongoing | completed | cancelled`)

### `registrations/{registrationId}` (e.g. `SKE-2026-8412`)
- **Normalized Candidate Reference Key**:
  - `userId` (string, equals `users/{uid}`)
  - `candidateReferenceKey` (string, equals `uid`)
  - `candidateRefPath` (string, `"users/{uid}"`)
  - `candidateRef` (Firestore `DocumentReference` pointing to `users/{uid}`)
- `eventId`, `eventTitle`, `eventDate`, `eventTime`, `eventVenue`, `eventCoverUrl`, `eventCategory`
- `candidateName`, `candidateEmail`, `candidatePhone`
- `seats`, `guestNames` (string[]), `specialRequests`
- `amountPaid`, `paymentMethod` (`free | upi_qr`), `transactionId` (UPI UTR), `paymentScreenshotUrl`
- `status` (`pending_approval | approved | rejected | cancelled`)
- `approvedAt`, `approvedBy`, `rejectionReason`
- **Entry Gate Attendance**:
  - `attendanceStatus` (`pending | checked_in`)
  - `checkedInAt` (ISO timestamp recorded at gate scan)
  - `checkedInBy` (admin UID / email)

### `media/{mediaId}` (Separate from Events)
- `id`, `title`, `caption`
- `type` (`photo | video`)
- `occasionTag` (`Kitty Party | Picnic | Festive Celebration | Brunch & Games | Family Gathering`)
- `eventId` (optional), `eventName` (optional)
- `driveFileId` (Google Drive file ID)
- `url` (e.g., `/api/drive/file/<fileId>`)
- `embedUrl` (`https://drive.google.com/file/d/<fileId>/preview`)
- `thumbnailUrl`
- `capturedDate`, `uploadedBy`, `createdAt`

---

## 2. Shared REST API Routes (for Flutter Admin App)

Authenticate admin calls using **either**:
- Header: `x-admin-secret: <ADMIN_API_SECRET>`
- Or Header: `Authorization: Bearer <Firebase Admin ID Token>`

### A. Upload Event Image or Gallery Photo/Video to Google Drive
`POST /api/drive/upload` (`multipart/form-data`)

Fields:
- `file` (required binary file)
- `category`: `"events"` | `"gallery"` | `"payments"`
- `title`, `caption`, `occasionTag`, `eventId`, `eventName`
- `saveToGallery`: `"true"` (auto-creates Firestore `media/{id}` record with Drive links)

Response (`201 Created`):
```json
{
  "success": true,
  "mediaDocId": "med-abc123",
  "mediaType": "photo",
  "file": {
    "fileId": "1A2B3C...",
    "proxyUrl": "/api/drive/file/1A2B3C...",
    "webViewLink": "https://drive.google.com/file/d/1A2B3C.../view",
    "embedUrl": "https://drive.google.com/file/d/1A2B3C.../preview",
    "thumbnailUrl": "https://drive.google.com/thumbnail?id=1A2B3C...&sz=w1200"
  }
}
```

### B. Stream / Delete Drive File
- `GET /api/drive/file/{fileId}` — Streams photo or video (supports HTTP `Range` for video scrubbing)
- `DELETE /api/drive/file/{fileId}` — Deletes file from Google Drive

### C. Register an Existing Drive Link into Firestore Media
- `GET /api/drive/media` — List gallery items
- `POST /api/drive/media` — Save a Google Drive link directly into Firestore `media`

### D. Entry Gate Barcode Check-In (Code-128 Scanner)
`POST /api/registrations/checkin`
```json
{
  "registrationId": "SKE-2026-8412",
  "adminUid": "flutter-admin-device-1"
}
```
Marks `attendanceStatus = "checked_in"` and sets `checkedInAt` to current timestamp if `status == "approved"`.
