import AppKit
import WebKit

private let paper = NSColor(srgbRed: 245 / 255.0, green: 241 / 255.0, blue: 233 / 255.0, alpha: 1)

private final class SwayApp: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate {
    private let testing = CommandLine.arguments.contains("--self-test")
    private var window: NSWindow!
    private var web: WKWebView!
    private var gameURL: URL?
    private var loaded = false
    private var lastFocus: Bool?
    private var recovering = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let page = Bundle.main.url(forResource: "Sway", withExtension: "html") else {
            showError("The bundled game file is missing.")
            return
        }
        gameURL = page
        NSApp.appearance = NSAppearance(named: .aqua)
        configureMenus()

        let style: NSWindow.StyleMask = [.titled, .closable, .miniaturizable, .resizable]
        let desktop = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
        let room = NSWindow.contentRect(forFrameRect: desktop.insetBy(dx: 12, dy: 12), styleMask: style)
        let minimum = NSSize(width: 375, height: 590)
        let size = NSSize(width: max(minimum.width, min(room.width, 930)),
                          height: max(minimum.height, min(room.height, 800)))
        let rect = NSRect(origin: .zero, size: size)
        window = NSWindow(contentRect: rect, styleMask: style, backing: .buffered, defer: false)
        window.title = "Sway Memory"
        window.isReleasedWhenClosed = false
        window.isRestorable = false
        window.backgroundColor = paper
        window.contentMinSize = minimum
        window.collectionBehavior = [.fullScreenPrimary]
        window.delegate = self
        let config = WKWebViewConfiguration()
        config.websiteDataStore = testing ? .nonPersistent() : .default()
        config.allowsAirPlayForMediaPlayback = false
        config.mediaTypesRequiringUserActionForPlayback = .all
        web = WKWebView(frame: rect, configuration: config)
        web.underPageBackgroundColor = paper
        web.allowsMagnification = false
        web.allowsBackForwardNavigationGestures = false
        web.allowsLinkPreview = false
        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        window.contentView = web
        window.initialFirstResponder = web
        window.center()
        window.makeKeyAndOrderFront(nil)
        if #available(macOS 14.0, *) {
            NSApp.activate()
        } else {
            NSApp.activate(ignoringOtherApps: true)
        }
        if testing {
            DispatchQueue.main.asyncAfter(deadline: .now() + 15) {
                print("Sway self-test timed out.")
                exit(1)
            }
        }
        web.loadFileURL(page, allowingReadAccessTo: page)
    }

    private func configureMenus() {
        let bar = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = bar.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let submenu = NSMenu(title: title)
            item.submenu = submenu
            return submenu
        }

        let app = menu("Sway")
        app.addItem(withTitle: "About Sway", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        app.addItem(.separator())
        let services = NSMenu(title: "Services")
        app.addItem(withTitle: "Services", action: nil, keyEquivalent: "").submenu = services
        NSApp.servicesMenu = services
        app.addItem(.separator())
        app.addItem(withTitle: "Hide Sway", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let hideOthers = app.addItem(withTitle: "Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
        hideOthers.keyEquivalentModifierMask = [.command, .option]
        app.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        app.addItem(.separator())
        app.addItem(withTitle: "Quit Sway", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")

        let file = menu("File")
        file.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let view = menu("View")
        let full = view.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        full.keyEquivalentModifierMask = [.command, .control]
        let win = menu("Window")
        win.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        win.addItem(.separator())
        win.addItem(withTitle: "Bring All to Front", action: #selector(NSApplication.arrangeInFront(_:)), keyEquivalent: "")
        NSApp.windowsMenu = win
        NSApp.mainMenu = bar
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if let window = window {
            if window.isMiniaturized { window.deminiaturize(nil) }
            window.makeKeyAndOrderFront(nil)
        }
        return true
    }

    // Only the bundled main document is allowed. Reject external links,
    // new windows, subframes and file drops.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let local = action.targetFrame?.isMainFrame == true
            && action.request.url?.isFileURL == true
            && action.request.url?.standardizedFileURL.path == gameURL?.standardizedFileURL.path
        decisionHandler(local ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        recovering = false
        lastFocus = nil
        window.makeFirstResponder(webView)
        updateFocus()
        if testing { testFirstMove(in: webView) }
    }

    // This run uses a nonpersistent data store and never touches the player's save.
    private func testFirstMove(in webView: WKWebView) {
        let steps: [(delay: Double, script: String)] = [
            (0, """
            const board = document.querySelector('#board');
            if (!board || !(board.getBoundingClientRect().width > 0)) return 'Sway board has no visible width';
            const start = document.querySelector('#start');
            if (!start) return 'Missing Cascade start button';
            window.testErrors = [];
            window.addEventListener('error', e => window.testErrors.push(e.message));
            window.addEventListener('unhandledrejection', e => window.testErrors.push(String(e.reason)));
            start.click();
            """),
            (0.6, """
            const tiles = document.querySelectorAll('button[data-tile].covered');
            if (tiles.length !== 9) return 'Expected 9 covered tiles, found ' + tiles.length +
              ', status ' + JSON.stringify({busy,phase: state.phase,visibility:document.visibilityState,
                messages:window.testErrors,animations:document.getAnimations().slice(0,2).map(a=>[a.playState,a.currentTime]),
                board:document.querySelector('#board').innerHTML.slice(0,220)});
            tiles[0].click();
            """),
            (1, """
            const run = JSON.parse(localStorage.getItem('sway-memory-v2'))?.runs?.Cascade0;
            if (!Number.isInteger(run?.hits) || !Number.isInteger(run?.misses) ||
                run.hits < 0 || run.misses < 0 || run.hits + run.misses !== 1)
                return 'Expected one Cascade guess in the temporary save';
            if (!document.querySelector('button[data-tile].covered')) return 'No tiles remain concealed';
            """)
        ]
        func check(_ index: Int) {
            guard index < steps.count else {
                print("Passed Sway Memory native preview, concealment, first guess and temporary save checks.")
                exit(0)
            }
            let step = steps[index]
            DispatchQueue.main.asyncAfter(deadline: .now() + step.delay) {
                webView.evaluateJavaScript("(() => { \(step.script) return 'ok'; })()") { result, error in
                    guard let status = result as? String, status == "ok" else {
                        print(error?.localizedDescription ?? (result as? String) ?? "Sway Memory check failed")
                        exit(1)
                    }
                    check(index + 1)
                }
            }
        }
        check(0)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loaded = false
        guard !recovering, let page = gameURL else {
            showError("The game stopped unexpectedly. Please reopen Sway.")
            return
        }
        recovering = true
        webView.loadFileURL(page, allowingReadAccessTo: page)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if !loaded { showError(error.localizedDescription) }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if !loaded { showError(error.localizedDescription) }
    }

    private func showError(_ message: String) {
        if testing { print(message); exit(1) }
        let alert = NSAlert()
        alert.messageText = "Sway could not start"
        alert.informativeText = message
        alert.addButton(withTitle: "Quit")
        alert.runModal()
        NSApp.terminate(nil)
    }

    private func setFocus(_ value: Bool) {
        guard loaded, lastFocus != value else { return }
        lastFocus = value
        if value { window.makeFirstResponder(web) }
        let name = value ? "swayfocus" : "swayblur"
        web.evaluateJavaScript("window.dispatchEvent(new Event('\(name)'))", completionHandler: nil)
    }

    private func updateFocus() {
        guard let window = window else { return }
        setFocus(NSApp.isActive && window.isKeyWindow && !window.isMiniaturized)
    }

    func windowDidResignKey(_ notification: Notification) { setFocus(false) }
    func windowWillMiniaturize(_ notification: Notification) { setFocus(false) }
    func applicationWillResignActive(_ notification: Notification) { setFocus(false) }
    func windowDidBecomeKey(_ notification: Notification) { updateFocus() }
    func windowDidDeminiaturize(_ notification: Notification) { updateFocus() }
    func applicationDidBecomeActive(_ notification: Notification) { updateFocus() }
}

let app = NSApplication.shared
private let delegate = SwayApp()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
