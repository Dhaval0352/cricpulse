# CricPulse deployment

## Deplexo Free

1. Sign in at [the dashboard](https://dashboard.deplexo.com/login). Stay on Free. Stop if asked to subscribe or add payment details.
2. Choose Deploy and select only Dhaval0352/cricpulse on main. Alternatively upload the main branch source ZIP without giving the host repository access.
3. Check the app name, Free tier, Web type, Dockerfile build, port 3000 and persistent mount /data. The repository root contains deplexo.yaml. The Docker image starts a single process and sets DB=/data/pulse.db.
4. For an initial basic-mode test, omit secrets. Open the HTTPS URL and /api/health. Confirm that live deliveries appear. Register a disposable fan, restart the app, then check that login and the sequence survive. Verify SQLite write permission on /data before relying on it. Do not move the database to /tmp.
5. Set AI_KEY in private runtime settings for a dedicated unbilled Gemini project. Docker supplies the Gemini endpoint and model defaults. Keep keys out of Git, frontend files, build arguments, logs and screenshots. Before enabling public chat, test moderation with a disposable account. For admin access use ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters for a previously unused email. Check that the credentials never appear in public responses.
6. Redeploy and inspect actual AI usage, fresh commentary, a harmless chat message and a match question. The configured flag alone does not establish connectivity.

## Release checks

From a separate checkout after npm ci, run **node smoke.mjs https://YOUR-APP-HOST** against your own app. Check HTTPS and inbound WebSocket upgrades. To verify the challenge target where allowed, append **50** as the final argument. Keep client and server clocks synchronized. Record the actual results and test in an incognito window.

Monitor RAM, storage, uptime and transfer through January 31. No free-host uptime guarantee is assumed. Keep independent backups using SQLite online backup, or stop the process before file-level backups. Restore a compatible build and database together. Builds predating the compact history format cannot read newer records.

- [Deployment settings](https://docs.deplexo.com/getting-started/quickstart/)
- [Persistent storage](https://docs.deplexo.com/operations/storage/)
- [Plan limits](https://deplexo.com/plans)
