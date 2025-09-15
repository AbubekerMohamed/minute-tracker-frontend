# Appwrite Setup for File Uploads

## Environment Variables

Add the following environment variables to your `.env` file in the backend environment (docker-compose or `.env` for backend):

```env
# Appwrite Configuration (used by backend only)
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your-project-id
APPWRITE_API_KEY=your-api-key
APPWRITE_BUCKET_ID=action-item-attachments

# Frontend Configuration
VITE_BACKEND_BASE_URL=http://localhost:4000
```

## Appwrite Setup Steps

1. **Create an Appwrite Project**

   - Go to [Appwrite Console](https://cloud.appwrite.io)
   - Create a new project
   - Copy the Project ID and add it to your `.env` file

2. **Create a Storage Bucket**

   - In your Appwrite project, go to Storage
   - Create a new bucket with ID: `action-item-attachments`
   - Set the following permissions:
     - Create: `users`
     - Read: `users`
     - Update: `users`
     - Delete: `users`

3. **Backend uses Appwrite SDK**

   The frontend no longer talks to Appwrite directly. The backend handles uploads, downloads, and deletes through secured endpoints.

4. **Configure File Types**
   The file upload component accepts the following file types:
   - Images: `image/*`
   - PDFs: `application/pdf`
   - Word documents: `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
   - Excel files: `application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
   - Text files: `text/plain`, `text/csv`

## Features

- **File Upload**: Users upload through backend endpoint `/api/files/upload`
- **File Management**: View `/api/files/:id/view`, download `/api/files/:id/download`, and delete `/api/files/:id`
- **File Validation**: Automatic validation of file types and sizes
- **Progress Tracking**: Visual feedback during upload process
- **Permission Control**: Only assigned users can manage attachments

## Usage

The file upload functionality is automatically integrated into the Action Items panel. Users with edit permissions can:

1. Upload files by clicking the upload area
2. View uploaded files with file names and sizes
3. Download files by clicking the download icon
4. Remove files by clicking the delete icon

## Security

- Files are stored securely in Appwrite storage
- Access is controlled through Appwrite's permission system
- File types and sizes are validated before upload
- Only authenticated users can upload/manage files
