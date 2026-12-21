# Deploy the personal demo on alwaysdata

Use the Free plan only for an eligible non-commercial demo. If the portal requests payment, stop. The free single web process can restart during maintenance. Monitor disk and availability through January 31. One URL serves the page, HTTP API and WebSocket.

## First install
1. Choose Node.js 24 in Environment → Node.js. Use the SSH account and host displayed under Remote access → SSH/SFTP. Do not share keys or passwords.
2. Run these commands from your hosting account home directory on a fresh account. Keep the project and SQLite data outside any directory served as static files.

    ```sh
    cd "$HOME" &&
    umask 077 &&
    mkdir -p cricpulse-data &&
    git clone https://github.com/Dhaval0352/cricpulse.git cricpulse &&
    cd cricpulse &&
    export NODEJS_VERSION=24 &&
    node -v &&
    npm ci --no-audit --no-fund &&
    npm run build
    ```

3. In Web → Sites configure the unused default account address as a Node.js site. Never overwrite an existing unrelated site. Use the project folder as working directory and **node server.mjs** as command. Select Node.js 24. Keep IP and PORT supplied by the host. Set idle time to 0 under Advanced if offered. Enable HTTPS.
4. Put the following variables in the private site environment. Replace ACCOUNT with the actual account name. Use a unique admin password of at least 12 characters. For basic mode omit all AI settings. For Gemini use an unbilled project and paste the real key only into private hosting settings. Do not put it in GitHub or share screenshots of secrets.

    ```text
    DB=/home/ACCOUNT/cricpulse-data/pulse.db
    ADMIN_EMAIL=your-admin-email
    ADMIN_PASSWORD=your-private-password
    AI_MODEL=gemini-3.1-flash-lite
    AI_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
    AI_KEY=your-private-key
    ```

5. Save, visit the HTTPS URL to start the process, then open /api/health. If the provider confirms a single trusted proxy overwrites or appends the real client IP, set PROXY_HOPS=1 to isolate IP throttling. Leave unset when directly accessible.
6. From a separate computer in a local checkout with dependencies installed run **node smoke.mjs https://ACCOUNT.alwaysdata.net** then repeat with **50** as the last argument on your own host. Time differences depend on client and server clock sync. Verify real AI independently. Test a harmless chat, ask “How many wickets have fallen?”, inspect a commentary line and check provider usage. An AI configured flag alone proves no requests succeeded.
7. Verify picks and sessions survive a controlled restart. A backup should include the entire SQLite database. Stop the site before file-level backups or use SQLite online backup. Deploy updates via git pull --ff-only, npm ci and npm run build in a new release directory, then switch the working directory. Keep the previous release for rollback. Back up before storage upgrades. Older builds cannot read compact history.

## References
- [Account limits](https://help.alwaysdata.com/en/docs/admin-billing/billing/public-cloud-prices/)
- [Node.js setup](https://help.alwaysdata.com/en/docs/web-hosting/languages/nodejs/configuration/)
- [Idle time and restart behavior](https://help.alwaysdata.com/en/docs/web-hosting/sites/misc/)
