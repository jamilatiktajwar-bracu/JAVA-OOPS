# Deploy StorySpace as a dynamic website + API

The Render Blueprint provisions one Spring Boot web service and PostgreSQL database. The Docker image bundles the shared StorySpace web client, so the website and API use the same HTTPS origin.

## Deploy

1. Open the Render dashboard and create a New → Blueprint deployment.
2. Connect jamilatiktajwar-bracu/JAVA-OOPS and approve the resources described by the root render.yaml. Review the service/database plan and pricing before approving.
3. Wait for the deployment and database migrations to finish.
4. Open the service root URL. It should display StorySpace. Verify /api/health returns {"status":"ok"} and /api/catalog returns published database titles.
5. The Render website is now dynamic on the same origin: its frontend requests /api/* directly, with no cross-origin proxy needed.
6. To keep GitHub Pages and packaged Android/iOS/desktop clients connected to the same database, add the GitHub repository Actions variable STORYSPACE_API_ROOT with the full API URL, for example https://YOUR-SERVICE.onrender.com/api. This is a public endpoint, not a secret. Re-run the GitHub Pages workflow to inject it into the static build, and rebuild the Android APK after setting it.
7. Register a test account on the deployed site. Confirm that a saved title and viewing progress appear after signing in from another supported client.

## Dynamic data behaviour

- PostgreSQL is the authoritative shared store for accounts, published catalogue metadata, library entries, progress/resume state, preferences, community reviews, follows and notifications.
- H2 is for local development and automated tests only.
- The client retains a local/offline catalogue shell for browsing when the API is unreachable. A visible connection panel distinguishes an unavailable/unconfigured cloud service from an offline device.
- Authenticated JSON responses are not service-worker cached. Device-local drafts, journals and UI preferences remain device-local unless a dedicated API endpoint is documented for them.

## Required before public production

- Review the Render plan, database cost and retention before approving resources.
- Keep CORS_ALLOWED_ORIGINS restricted to exact site origins. The Blueprint includes the current GitHub Pages origin and Capacitor origins; add any custom domain explicitly.
- Use TLS, a unique generated TOKEN_SECRET, database backups with point-in-time recovery, monitoring, and a staged migration rollout.
- Configure email verification, password reset, token refresh/revocation, rate limiting, abuse controls and account/device limits.
- Configure licensed media ingestion/delivery, HLS/DASH, CDN and DRM before offering commercial streaming. The current media providers fail closed and do not grant public source-video URLs.
- Configure and test a compliant payment provider before enabling paid membership. Checkout/webhook adapters are disabled by default.

The Blueprint is ready in the repository, but creating Render infrastructure requires approval in the project owner's Render account. No cloud service or database is created merely by committing this file.
