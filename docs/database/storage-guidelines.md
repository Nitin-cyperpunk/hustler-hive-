# Storage guidelines

The migration `20261023000700_create_storage_bucket.sql` creates the `community-media` bucket with a 10 MB limit and JPEG, PNG, WebP, GIF, and SVG MIME types. It allows public reads, organizer/editor-level uploads and updates, and admin-level deletes according to the database helper. Existing path conventions include `events/{event-id}/{filename}`, `projects/{project-id}/{filename}`, and `gallery/{filename}`.

Public reads make the object contents public. Do not place private documents or personal records in this bucket. Preserve path conventions and validate file type, size, and relevant metadata on the server as well as in the UI. Keep authorization in RLS/storage policies; client-side checks are not sufficient.

Changes to bucket visibility, MIME/size limits, path conventions, or storage policies require maintainer review and a migration. Consider existing objects and deployed app compatibility. Test upload, read, overwrite, and delete outcomes with the intended roles on local/development data. Never remove or weaken a policy to get an upload working without a reviewed replacement.
