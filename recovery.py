"""Playwright regression checks against a disposable localhost CricPulse server."""
import os
from playwright.sync_api import sync_playwright

origin = "http://127.0.0.1:" + str(int(os.getenv("PORT", "3000")))
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME"), args=["--no-sandbox"])
    page = browser.new_page(reduced_motion="reduce")
    page.goto(origin)
    page.wait_for_selector(".score")
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.evaluate("navigator.serviceWorker.controller ? true : new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), {once:true}))")
    # Intercept the worker's network fetch. A failed API must never return cached data.
    intercepted = []
    def outage(route):
        intercepted.append(route.request.url)
        route.fulfill(status=503, body="Unavailable")
    page.context.route(origin + "/**", outage)
    assert page.evaluate("fetch('/').then(r => r.text()).then(s=>s.includes('id=\"root\"'))")
    assert origin + "/" in intercepted
    assert page.evaluate("fetch('/api/health').then(r => r.status)") == 503
    print("Cached shell survives a 503. API failure stays visible.")
    page.close()

    page = browser.new_page(service_workers="block", reduced_motion="reduce")
    page.route(origin + "/api/matches", outage, times=1)
    page.add_init_script("""
        window.attempts = [];
        window.WebSocket = class extends WebSocket {
          constructor(url) {
            super(url);
            attempts.push(Number(new URL(url).searchParams.get("since")));
            if (attempts.length === 1)
              this.addEventListener("message", e => e.stopImmediatePropagation());
          }
        };
    """)
    page.goto(origin)
    for _ in range(90):
        if page.evaluate("attempts.length === 2 && JSON.parse(localStorage.score).seq > attempts[0]+1"):
            break
        page.wait_for_timeout(200)
    else:
        raise AssertionError("No recovered score within 18 seconds")
    cursors = page.evaluate("attempts")
    assert cursors[0] == cursors[1], cursors
    print("Snapshot retry, silent socket recovery and cursor reuse passed.")
    browser.close()
