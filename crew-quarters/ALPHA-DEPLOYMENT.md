# Crew Universe — private Alpha deployment

This application is **not** the production SI Mothership. Deploy the `crew-quarters` branch into a **separate Railway project and service**, with root directory `/crew-quarters`, using `node alpha-server.cjs` as its start command.

## Required environment
- `CREW_ORIGIN`: the exact public HTTPS origin, with no trailing slash (e.g. `https://crew-alpha.example.com`). The app rejects requests from other origins.
- `CREW_TEACHER_PASSWORD`: unique high-entropy teacher password, **at least 16 characters**. Never commit or share this value.
- `CREW_DATA_FILE=/data/crew-universe.json`: persistent student/account/economy state.
- `CREW_ASSET_DIR=/data/crew-assets`: persistent uploaded artwork.
- `NODE_ENV=production`.
- `PORT`: Railway-provided automatically; do not override unless required.

Attach a **new persistent volume** to the isolated Alpha service at `/data`. Do **not** attach the production Mothership volume or copy its data.

## Private access
The teacher dashboard is protected by HTTP Basic authentication. Student accounts require single-use activation links and secure device cookies. **The student landing page itself is not access-gated**. Before distributing the Alpha URL, add Railway-level access protection or a separate private access gateway if the site must be invisible to the public.

## Preflight
1. Confirm `crew-quarters-checks` passes, including 23 Node tests, Chromium smoke, and real-data browser lifecycle.
2. Create a new project/service for this branch only; do not change the production project's deployment source or branch.
3. Configure HTTPS domain first, then set `CREW_ORIGIN` to the exact origin.
4. Set unique teacher credentials and persistent volume variables.
5. Verify teacher authentication, student activation, upload persistence, and dorm persistence across a restart.
6. Verify no production Mothership service, variables, domains, or volumes changed.

Do not distribute real student information or activation links until private access and backup procedures have been verified.
