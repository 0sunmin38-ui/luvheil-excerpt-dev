"""Run with Python Playwright and an installed browser, e.g. python3 tests/onboarding-regression.py."""
import os
import sys
import time
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from local_server import AppHandler


class SlowPreviewHandler(AppHandler):
    def do_GET(self):
        if self.headers.get("Sec-Fetch-Dest") == "iframe":
            time.sleep(0.5)
        super().do_GET()


def check(browser, url, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=width < 900)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""
      window.earlyTourCards = [];
      function checkCard() {
        const card = document.querySelector('#tour[open] #tourCard');
        if (card && !card.classList.contains('placed') &&
            getComputedStyle(card).visibility === 'visible') {
          earlyTourCards.push(card.innerText);
        }
        requestAnimationFrame(checkCard);
      }
      requestAnimationFrame(checkCard);
    """)
    page.goto(url)
    page.wait_for_selector("#tour[open] #tourNext:enabled")
    assert not page.evaluate("earlyTourCards")
    assert page.inner_text("#tourTitle") == "글 붙여넣기"
    original = page.evaluate("localStorage.getItem(KEY)")
    for index in range(6):
        page.wait_for_function("""() => {
          const s = document.querySelector('#tourSpot').getBoundingClientRect();
          const c = document.querySelector('#tourCard').getBoundingClientRect();
          return s.width && s.height && (s.bottom <= c.top || s.top >= c.bottom ||
            s.left >= c.right || s.right <= c.left);
        }""")
        assert page.inner_text("#tourCount") == f"{index+1} / 6"
        if index in (2, 3):
            preview = page.frame(name="excerpt-tour-preview")
            page.wait_for_function("!document.querySelector('#tourSpot').getAnimations().length")
            selectors = ['[data-tab="1"]', '[data-tab="0"]'] if index == 2 else [
                '.text-kind-tabs button:last-of-type', '.text-kind-tabs button:first-of-type']
            for selector in selectors:
                rect = preview.locator(selector).first.bounding_box()
                x, y = rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2
                if width < 900:
                    page.touchscreen.tap(x, y)
                else:
                    page.mouse.click(x, y)
                assert "is-on" in preview.locator(selector).first.get_attribute("class")
        if index == 2:
            for label in ["서명", "테마"]:
                page.locator("#tourTabs").get_by_text(label).click()
        if index == 5:
            preview = page.frame(name="excerpt-tour-preview")
            assert preview.locator(".canvas-signature").first.inner_text() == "Nine @hearts"
            assert preview.locator("#canvas .blk-bubble").count() == 3
            assert preview.locator("#canvas .is-me").count() >= 1
            assert '"sold out"' in preview.inner_text("#canvas")
        page.click("#tourNext")
    page.wait_for_selector("#tour iframe", state="detached")
    assert page.evaluate("localStorage.getItem(KEY)") == original
    page.reload()
    assert not page.locator("#tour[open]").count()
    page.evaluate("S.blocks = [{id:'mine',type:'text',text:'내 작업'}];save();render()")
    page.click("#btnTour")
    page.wait_for_selector("#tour[open] #tourNext:enabled")
    assert page.inner_text("#tourTitle") == "글 붙여넣기"
    page.click("#tourNext")
    page.click("#tourPrev")
    page.click("#tourSkip")
    page.wait_for_selector("#tour iframe", state="detached")
    assert page.evaluate("S.blocks[0].text === '내 작업' && snapOf() === localStorage.getItem(KEY)")
    assert not page.evaluate("earlyTourCards")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), SlowPreviewHandler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL"))
        try:
            for size in [(390, 844), (1440, 900), (740, 360)]:
                check(browser, f"http://127.0.0.1:{server.server_port}/", *size)
        finally:
            browser.close()
            server.shutdown()
