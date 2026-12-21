import WebKit
import SwiftUI
import Translation
import PDFKit
import Vision

// Attached to the local Capacitor content only. No document or voice data goes to a server.
@available(iOS 14.0, *)
@MainActor
final class GuideBridge: NSObject, WKScriptMessageHandlerWithReply {
    private weak var owner: UIViewController?
    private static weak var installed: WKWebView?
    private static func web(in view: UIView) -> WKWebView? {
        if let w = view as? WKWebView { return w }
        for child in view.subviews {
            if let w = web(in: child) { return w }
        }
        return nil
    }
    static func install(_ controller: UIViewController?) {
        guard let controller = controller, let webView = web(in: controller.view),
              installed !== webView else { return }
        let handler = GuideBridge()
        handler.owner = controller
        webView.configuration.userContentController.addScriptMessageHandler(handler, contentWorld: .page, name: "yiGuide")
        installed = webView
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.protocol == "capacitor",
              message.frameInfo.securityOrigin.host == "localhost",
              let body = message.body as? [String: Any] else {
            replyHandler(nil, "仅限应用内操作"); return
        }
        if body["kind"] as? String == "pdf", let encoded = body["data"] as? String,
           encoded.count <= 31000000, let data = Data(base64Encoded: encoded) {
            DispatchQueue.global(qos: .userInitiated).async {
                let result = GuidePDF.extract(data)
                DispatchQueue.main.async { replyHandler(result, result == nil ? "无法读取该文件，请检查密码或改用文字粘贴。" : nil) }
            }
            return
        }
        guard let texts = body["texts"] as? [String], !texts.isEmpty, texts.count <= 500,
              texts.allSatisfy({ $0.count <= 3000 }),
              let host = owner, host.presentedViewController == nil else {
            replyHandler(nil, "无法打开翻译，请稍后再试。"); return
        }
        if #available(iOS 18.0, *) {
            var completed = false
            let view = GuideTranslation(texts: texts) { [weak host] result, problem in
                guard !completed else { return }
                completed = true
                host?.dismiss(animated: true)
                replyHandler(result, problem)
            }
            let vc = UIHostingController(rootView: view)
            vc.isModalInPresentation = true
            vc.sheetPresentationController?.detents = [.medium()]
            host.present(vc, animated: true)
        } else {
            replyHandler(nil, "系统翻译需要 iOS 18 或更新版本。也可以粘贴双语稿。")
        }
    }
}

private enum GuidePDF {
    static func extract(_ data: Data) -> [String]? {
        guard let document = PDFDocument(data: data), !document.isLocked,
              document.pageCount > 0, document.pageCount <= 100 else { return nil }
        var pages = [String]()
        for i in 0..<document.pageCount {
            let pageText: String = autoreleasepool {
                guard let page = document.page(at: i) else { return "" }
                let direct = (page.string ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                if direct.count > 8 && !direct.contains("�") { return direct }
                let box = page.bounds(for: .mediaBox)
                guard box.width > 0, box.height > 0 else { return direct }
                let scale = 1700 / max(box.width, box.height)
                let size = CGSize(width: box.width * scale, height: box.height * scale)
                guard let image = page.thumbnail(of: size, for: .mediaBox).cgImage else { return direct }
                let req = VNRecognizeTextRequest()
                req.recognitionLevel = .accurate
                req.recognitionLanguages = ["zh-Hans", "en-US"]
                req.usesLanguageCorrection = true
                do {
                    try VNImageRequestHandler(cgImage: image, options: [:]).perform([req])
                    let words = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
                    return words.isEmpty ? direct : words.joined(separator: "\n")
                } catch { return direct }
            }
            pages.append(pageText)
        }
        return pages
    }
}

@available(iOS 18.0, *)
private struct GuideTranslation: View {
    let texts: [String]
    let finish: ([String]?, String?) -> Void
    @State private var progress = 0
    @State private var stopped = false
    var body: some View {
        VStack(spacing: 18) {
            Image(systemName: "character.bubble").font(.largeTitle).foregroundStyle(.teal)
            Text("正在翻译导游词").font(.headline)
            Text("首次使用请允许下载中英文语言包。").font(.subheadline)
            ProgressView(value: Double(progress), total: Double(texts.count))
            Text("\(progress) / \(texts.count)").monospacedDigit()
            Button("取消") { stopped = true; finish(nil, "已取消翻译，讲稿已保留。") }
        }
        .padding(32)
        .translationTask(source: Locale.Language(identifier: "zh-Hans"), target: Locale.Language(identifier: "en")) { session in
            do {
                var result = [String]()
                for source in texts {
                    if stopped || Task.isCancelled { return }
                    let response = try await session.translate(source)
                    result.append(response.targetText)
                    progress = result.count
                }
                if !stopped { finish(result, nil) }
            } catch {
                if !stopped { finish(nil, "系统翻译未完成。请检查已下载的中英文语言包，或粘贴双语稿。") }
            }
        }
    }
}

