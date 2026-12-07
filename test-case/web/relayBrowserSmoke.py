"""Run the woodland relay in a built static site with Python Playwright and Chromium."""
import argparse
from contextlib import contextmanager
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright


GRAPHICS_FLAGS = ["--enable-webgl", "--enable-unsafe-swiftshader"]
FRAME_PROBE = """
const request = window.requestAnimationFrame.bind(window);
const cancel = window.cancelAnimationFrame.bind(window);
const pending = new Set();
window.frameProbe = { rendered: 0, pending };
window.requestAnimationFrame = cb => {
  const id = request(t => { pending.delete(id); frameProbe.rendered++; cb(t); });
  pending.add(id);
  return id;
};
window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
"""


def ready(page, url):
    page.goto(url, wait_until="load", timeout=90000)
    page.wait_for_selector("#open:enabled", timeout=60000)
    page.evaluate("() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))")


def screenshot(page, path):
    return page.screenshot(path=path, scale="css", timeout=60000)


def output_value(page, index):
    return page.locator(".dial output").nth(index).inner_text()


def dial(page, steps, touch=False):
    for index, count in enumerate(steps):
        control = page.locator(".dial").nth(index)
        for _ in range(count):
            if touch:
                control.tap()
            else:
                control.click()


def terminal_point(page):
    box = page.locator("#world").bounding_box()
    for rx, ry in [(0.56, 0.58), (0.53, 0.55), (0.55, 0.52), (0.53, 0.61), (0.58, 0.55)]:
        x, y = box["x"] + box["width"] * rx, box["y"] + box["height"] * ry
        page.mouse.move(x, y)
        if page.locator("#world").evaluate("c => c.style.cursor === 'pointer'"):
            return x, y
    raise AssertionError("CRT could not be hit in the rendered scene")


def graphics_info(page):
    return page.evaluate("""() => {
      const g = document.querySelector('#world').getContext('webgl2');
      const info = g.getExtension('WEBGL_debug_renderer_info');
      return { version: g.getParameter(g.VERSION), device: info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER), dpr: devicePixelRatio };
    }""")


def desktop(browser, url, out, results):
    with tempfile.TemporaryDirectory(prefix="woodland-relay-video-") as video_dir:
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1,
                                  record_video_dir=video_dir, record_video_size={"width": 800, "height": 500})
        ctx.add_init_script(FRAME_PROBE)
        page = ctx.new_page()
        errors, requests = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: requests.append(req.url))
        ready(page, url)
        results["desktopGraphics"] = graphics_info(page)
        first = screenshot(page, out / "桌面待机.png")
        page.wait_for_timeout(550)
        second = page.screenshot(scale="css")
        assert hashlib.sha256(first).digest() != hashlib.sha256(second).digest()
        # A cancelled stroke and a click on empty ground both leave the terminal closed.
        page.mouse.click(32, 860)
        assert page.locator("#panel").is_hidden()
        x, y = terminal_point(page)
        page.mouse.down()
        page.locator("#world").dispatch_event("pointercancel", {"pointerId": 1})
        page.mouse.up()
        assert page.locator("#panel").is_hidden()
        page.mouse.click(x, y)
        assert page.locator("#panel").is_visible()
        page.locator("#send").click()
        assert all(name in page.locator("#feedback").inner_text() for name in ["频率", "相位", "增益"])
        dial(page, [1, 1, 0])
        screenshot(page, out / "桌面调谐.png")
        page.keyboard.press("Escape")
        assert page.locator("#open").evaluate("b => b === document.activeElement")
        page.keyboard.press("Enter")
        assert output_value(page, 0) == "2 周"
        page.keyboard.down("Enter")
        page.keyboard.down("Enter")
        page.keyboard.up("Enter")
        assert output_value(page, 0).endswith("3 周")
        dial(page, [0, 0, 3])
        page.locator("#send").click()
        assert page.locator("#panel-title").inner_text() == "收到回信"
        assert page.locator("#matched").inner_text().startswith("3 / 3")
        screenshot(page, out / "桌面回信.png")
        page.locator("#next").click()
        assert page.locator("#status").inner_text() == "待机"
        # Play the second signal using native keyboard controls only.
        page.keyboard.press("Enter")
        for n in [1, 3, 2]:
            for _ in range(n):
                page.keyboard.press("Space")
            page.keyboard.press("Tab")
        page.keyboard.press("Enter")
        assert page.locator("#panel-title").inner_text() == "收到回信"
        assert not errors, errors
        origin = urlsplit(url).netloc
        assert all(urlsplit(req).netloc == origin for req in requests if req.startswith(("http:", "https:")))
        results["desktop"] = {"firstRound": "CRT → 失配 → 对准 → 回信 → 下一局",
                              "secondRound": "纯键盘收到回信", "motionChanged": True,
                              "pageErrors": errors, "requests": sorted({urlsplit(r).path for r in requests if r.startswith("http")})}
        video = page.video
        ctx.close()
        video.save_as(out / "桌面实录.webm")
        video.delete()


def touch_and_recovery(browser, url, out, results):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                              is_mobile=True, has_touch=True)
    ctx.add_init_script(FRAME_PROBE)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    ready(page, url)
    results["touchGraphics"] = graphics_info(page)
    screenshot(page, out / "竖屏待机.png")
    hit = terminal_point(page)
    page.touchscreen.tap(*hit)
    assert page.locator("#panel").is_visible()
    dial(page, [1, 1, 0], touch=True)
    screenshot(page, out / "竖屏调谐.png")
    page.evaluate("""() => {
      const gl = document.querySelector('#world').getContext('webgl2');
      window.loss = gl.getExtension('WEBGL_lose_context'); loss.loseContext();
    }""")
    page.wait_for_selector("#graphics:visible")
    assert page.locator(".dial").first.is_disabled()
    assert page.evaluate("frameProbe.pending.size") == 0
    page.locator(".dial").first.evaluate("b => b.click()")
    page.wait_for_timeout(300)
    page.evaluate("() => loss.restoreContext()")
    page.wait_for_selector("#graphics", state="hidden")
    assert output_value(page, 0) == "2 周" and output_value(page, 1).endswith("90°")
    dial(page, [1, 0, 3], touch=True)
    page.locator("#send").tap()
    assert page.locator("#panel-title").inner_text() == "收到回信"
    screenshot(page, out / "竖屏回信.png")
    page.locator("#next").tap()
    page.locator("#open").tap()
    # Observe the actual pagehide after the application's own dispose handler.
    page.evaluate("""() => {
      const button=document.querySelector('.dial'), output=button.querySelector('output');
      const gl=document.querySelector('#world').getContext('webgl2'), deleted={};
      for(const method of ['deleteBuffer','deleteTexture','deleteProgram','deleteFramebuffer']) {
        const original=gl[method].bind(gl); deleted[method]=0;
        gl[method]=(...args)=>{ deleted[method]++; return original(...args); };
      }
      addEventListener('pagehide',()=>{
        const oldValue=output.textContent; button.click();
        sessionStorage.setItem('relay-release-proof',JSON.stringify({
          contextReleased:gl.isContextLost(),pending:frameProbe.pending.size,
          oldButtonInactive:oldValue===output.textContent,deleted
        }));
      },{once:true});
    }""")
    page.goto(urljoin(url, "architecture.html"))
    released = page.evaluate("JSON.parse(sessionStorage.getItem('relay-release-proof'))")
    assert released["contextReleased"] and released["pending"] == 0 and released["oldButtonInactive"], released
    assert all(v > 0 for v in released["deleted"].values()), released
    page.go_back(wait_until="load")
    page.wait_for_function("document.querySelector('#open')?.disabled === false")
    if page.locator("#panel").is_hidden():
        page.locator("#open").tap()
    page.locator(".dial").first.tap()
    assert output_value(page, 0) == "2 周"
    assert not errors, errors
    results["touch"] = {"viewport": [390, 844], "input": "Chromium 触屏模拟", "receiptAfterRestore": True,
                        "pageErrors": errors, "pagehide": released}
    ctx.close()


@contextmanager
def native_tabs(p):
    # Playwright's standard emulation keeps background tabs focused. The browser's
    # default context exposes real visibility transitions with no focus override.
    with tempfile.TemporaryDirectory(prefix="woodland-native-tabs-", ignore_cleanup_errors=True) as profile:
        args = [p.chromium.executable_path, "--headless=new", "--no-first-run", "--no-default-browser-check",
                "--remote-debugging-port=0", "--user-data-dir=" + profile, *GRAPHICS_FLAGS, "about:blank"]
        child = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            port_file = Path(profile) / "DevToolsActivePort"
            for _ in range(150):
                if port_file.is_file() and port_file.stat().st_size:
                    break
                time.sleep(0.1)
            port = port_file.read_text().splitlines()[0]
            browser = p.chromium.connect_over_cdp("http://127.0.0.1:" + port, no_defaults=True)
            try:
                yield browser.contexts[0]
            finally:
                browser.close()
        finally:
            if child.poll() is None:
                child.terminate()
            child.wait(timeout=15)


def background(p, url, results):
    with native_tabs(p) as ctx:
        ctx.add_init_script(FRAME_PROBE)
        page = ctx.pages[0]
        page.set_viewport_size({"width": 1000, "height": 700})
        ready(page, url)
        page.locator("#open").click()
        dial(page, [1, 0, 0])
        page.locator("#close").click()
        with ctx.expect_page() as opened:
            page.evaluate("() => { window.open('about:blank', '_blank'); }")
        other = opened.value
        other.bring_to_front()
        page.wait_for_function("document.hidden", polling=100)
        frozen = page.evaluate("frameProbe.rendered")
        other.wait_for_timeout(350)
        # Chromium can retain a scheduled callback while it suspends a background tab.
        assert page.evaluate("frameProbe.rendered") == frozen
        pending_while_hidden = page.evaluate("frameProbe.pending.size")
        page.bring_to_front()
        page.wait_for_function("n => !document.hidden && frameProbe.rendered > n", arg=frozen)
        page.set_viewport_size({"width": 850, "height": 740})
        page.mouse.click(*terminal_point(page))
        assert output_value(page, 0) == "2 周"
        dial(page, [1, 1, 3])
        page.locator("#send").click()
        assert page.locator("#panel-title").inner_text() == "收到回信"
        page.reload(wait_until="load")
        page.wait_for_selector("#open:enabled")
        assert page.locator("#status").inner_text() == "待机" and page.locator("#panel").is_hidden()
        results["visibility"] = {"browserQueuedCallbacksWhileHidden": pending_while_hidden, "hiddenFrameCountUnchanged": True,
                                 "resumeAndResizePickedCRT": True, "receipt": True, "reload": "待机"}


def site_and_no_webgl(p, browser, url, results):
    page = browser.new_page()
    checks = {}
    for name in ["index.html", "architecture.html"]:
        response = page.goto(urljoin(url, name))
        assert response.status == 200
        resources = page.evaluate("performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname)")
        assert not any("/relay-" in path for path in resources), resources
        checks[name] = {"status": response.status, "gameChunks": 0}
    page.close()
    disabled = p.chromium.launch(args=["--disable-webgl", "--disable-webgl2"])
    page = disabled.new_page()
    page.goto(url)
    page.wait_for_selector("#graphics:visible")
    assert "WebGL 2" in page.locator("#graphics").inner_text() and page.locator("#open").is_disabled()
    disabled.close()
    results["siteEntries"] = checks
    results["unsupported"] = "可读提示，入口停用"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="URL of the built relay.html")
    parser.add_argument("evidence", type=Path, help="Output directory for screenshots, a recording and JSON")
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=GRAPHICS_FLAGS)
        results = {"browser": browser.version}
        desktop(browser, args.url, args.evidence, results)
        print("Desktop mouse, keyboard, replay and recording passed", flush=True)
        touch_and_recovery(browser, args.url, args.evidence, results)
        print("Touch, context recovery and disposal passed", flush=True)
        background(p, args.url, results)
        print("Native background tab, resize and reload passed", flush=True)
        site_and_no_webgl(p, browser, args.url, results)
        browser.close()
    (args.evidence / "浏览器验证.json").write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print("Static entries and unavailable graphics passed", flush=True)


if __name__ == "__main__":
    main()
