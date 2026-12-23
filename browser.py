"""Run against a disposable local database in basic mode."""
import os
import time
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME"), args=["--no-sandbox"])
    t = browser.new_page()
    errors = []
    t.on("pageerror", lambda err: errors.append(str(err)))
    t.set_default_timeout(5000)
    t.goto(os.getenv("LOCAL_URL", "http://127.0.0.1:3000"))
    t.wait_for_selector(".score")
    t.evaluate("document.fonts.ready")
    def click(name):
        t.get_by_role("button", name=name, exact=True).first.click()
    def navigate(name):
        if t.locator(".menuTrigger").is_visible():
            click("Open menu")
            t.locator(".routes").get_by_role("button",name=name,exact=True).click()
        else:
            t.locator("nav").get_by_role("button",name=name,exact=True).click()
    navigate("Predict")
    navigate("Ask AI")
    click("Go back")
    t.wait_for_selector('.pageTitle h1:text-is("Predict")')
    t.go_back()
    t.wait_for_selector(".score")
    assert not t.locator(".pageBack").count()
    t.go_forward()
    t.wait_for_selector('.pageTitle h1:text-is("Predict")')
    click("Go back")
    t.wait_for_selector(".score")
    for w in [360,390,768,1024,1440,1920]:
        t.set_viewport_size({"width":w,"height":900})
        for tab in ["Match","Scorecard","Predict","Fan chat","Ask AI"]:
            navigate(tab)
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,tab)
    t.set_viewport_size({"width":390,"height":844})
    navigate("Predict")
    click("Sign in")
    click("Create account")
    email=str(time.time())+"@example.org"
    def credentials():
        t.fill("[name=email]",email)
        t.fill("[name=password]","example123")
        click("Create account" if t.locator("[name=name]").count() else "Continue")
        t.wait_for_selector(".webMenu[data-signed-in=true]")
    t.fill("[name=name]","Local Fan")
    credentials()
    t.locator(".choices button").nth(1).click()
    click("Lock prediction")
    t.wait_for_selector(".prediction .primary:has-text('Saved')")
    assert t.locator(".choices button").first.is_disabled()
    click("Open menu"); click("Sign out")
    click("Sign in")
    credentials()
    t.wait_for_selector(".score")
    click("Open menu"); click("My dashboard")
    t.wait_for_selector(".result:has-text('Over')")
    navigate("Fan chat")
    t.fill("[name=text]","Nice shot")
    click("Send")
    t.wait_for_selector(".message b")
    navigate("Ask AI")
    click("Top scorer")
    click("Send")
    t.wait_for_selector(".reply strong")
    navigate("Predict")
    t.wait_for_selector(".result em:has-text('pts')",timeout=60000)
    print(t.locator(".result").first.inner_text())
    assert "Actual" in t.locator(".result").first.inner_text()
    assert t.locator(".rank").count()>0
    click("Open menu"); click("Sign out")
    navigate("Match")
    t.set_viewport_size({"width":1366,"height":900})
    nav_x = t.locator("nav").bounding_box()["x"]
    click("Sign in")
    credentials()
    t.wait_for_selector(".score")
    assert abs(t.locator("nav").bounding_box()["x"] - nav_x) < 1
    for width in [320,390,768,900,901,1051,1366]:
        t.set_viewport_size({"width":width,"height":900})
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    click("Open menu"); click("My dashboard")
    t.wait_for_selector(".accountHead")
    click("Open menu"); click("Sign out")
    navigate("Match")
    t.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    t.wait_for_function("localStorage.getItem('score')!==null")
    t.context.set_offline(True)
    t.reload()
    t.wait_for_selector("text=Saved score")
    assert not errors,errors
    print("Responsive pages, picks, re-login, settlement, chat, ask and offline passed.")
    browser.close()
