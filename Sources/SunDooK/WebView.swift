import SwiftUI
import WebKit

let home: URL = {
    #if DEBUG
    // The simulator test opens the demo version, which needs no account.
    if let s = ProcessInfo.processInfo.environment["SUNDOOK_URL"], let u = URL(string: s) { return u }
    #endif
    return URL(string: "https://mahabulahem.github.io/ali-markt/")!
}()

struct WebView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WebController { WebController() }
    func updateUIViewController(_ c: WebController, context: Context) {}
}

final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private let offline = UIStackView()
    private var files: [ObjectIdentifier: URL] = [:]

    override func viewDidLoad() {
        super.viewDidLoad()
        let yellow = UIColor(red: 1, green: 0.84, blue: 0.04, alpha: 1)
        view.backgroundColor = yellow
        let conf = WKWebViewConfiguration()
        conf.allowsInlineMediaPlayback = true
        // WKWebView has no window.print(), so hand it to the iPhone's own print sheet.
        conf.userContentController.addUserScript(WKUserScript(
            source: "window.print = () => window.webkit.messageHandlers.print.postMessage(0);",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        conf.userContentController.add(self, name: "print")
        web = WKWebView(frame: view.bounds, configuration: conf)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.isOpaque = false
        web.backgroundColor = yellow
        view.addSubview(web)

        let label = UILabel()
        label.text = "لا يوجد اتصال بالإنترنت"
        label.font = .preferredFont(forTextStyle: .title2)
        label.textColor = .black
        let retry = UIButton(configuration: .filled(), primaryAction: UIAction(title: "إعادة المحاولة") { [weak self] _ in self?.start() })
        retry.configuration?.baseBackgroundColor = .black
        retry.configuration?.baseForegroundColor = yellow
        offline.axis = .vertical
        offline.spacing = 20
        offline.alignment = .center
        offline.addArrangedSubview(label)
        offline.addArrangedSubview(retry)
        offline.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(offline)
        NSLayoutConstraint.activate([
            offline.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            offline.centerYAnchor.constraint(equalTo: view.centerYAnchor),
        ])
        start()
    }

    private func start() {
        offline.isHidden = true
        web.isHidden = false
        web.load(URLRequest(url: home))
    }

    private func isOurs(_ u: URL) -> Bool { u.host == home.host && u.path.hasPrefix(home.path) }

    private func top() -> UIViewController {
        var c: UIViewController = self
        while let p = c.presentedViewController, !p.isBeingDismissed { c = p }
        return c
    }

    private func present(sheet c: UIViewController) {
        c.popoverPresentationController?.sourceView = view
        c.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        top().present(c, animated: true)
    }

    // MARK: Navigation

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler done: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { return done(.cancel) }
        if a.shouldPerformDownload { return done(.download) }
        // A nil target frame is a new window: createWebViewWith handles it.
        guard let frame = a.targetFrame, frame.isMainFrame else { return done(.allow) }
        if ["blob", "about", "data"].contains(u.scheme ?? "") || isOurs(u) { return done(.allow) }
        UIApplication.shared.open(u)
        done(.cancel)
    }

    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler done: @escaping (WKNavigationResponsePolicy) -> Void) {
        done(r.canShowMIMEType ? .allow : .download)
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let e = e as NSError
        // Cancelled, or turned into a download: the page itself is still fine.
        if w !== web || e.code == NSURLErrorCancelled || e.domain == "WebKitErrorDomain" { return }
        web.isHidden = true
        offline.isHidden = false
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

    // MARK: New windows

    func webView(_ w: WKWebView, createWebViewWith conf: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let u = a.request.url else { return nil }
        if u.scheme != "blob" {
            UIApplication.shared.open(u)
            return nil
        }
        // A file made inside the app, such as an invoice PDF: show it on top with a Done button.
        let page = UIViewController()
        let v = WKWebView(frame: page.view.bounds, configuration: conf)
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.navigationDelegate = self
        v.uiDelegate = self
        page.view.backgroundColor = .systemBackground
        page.view.addSubview(v)
        page.navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak page] _ in page?.dismiss(animated: true) })
        top().present(UINavigationController(rootViewController: page), animated: true)
        return v
    }

    // MARK: Files

    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }

    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename name: String, completionHandler done: @escaping (URL?) -> Void) {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let file = dir.appendingPathComponent(name)
        files[ObjectIdentifier(d)] = file
        done(file)
    }

    func downloadDidFinish(_ d: WKDownload) {
        guard let f = files.removeValue(forKey: ObjectIdentifier(d)) else { return }
        present(sheet: UIActivityViewController(activityItems: [f], applicationActivities: nil))
    }

    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        files.removeValue(forKey: ObjectIdentifier(d))
        let a = UIAlertController(title: "تعذّر حفظ الملف", message: e.localizedDescription, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "حسناً", style: .default))
        present(sheet: a)
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        let p = UIPrintInteractionController.shared
        p.printFormatter = web.viewPrintFormatter()
        p.present(animated: true)
    }

    // MARK: alert() and confirm()

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "حسناً", style: .default) { _ in done() })
        present(sheet: a)
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in done(false) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in done(true) })
        present(sheet: a)
    }
}
