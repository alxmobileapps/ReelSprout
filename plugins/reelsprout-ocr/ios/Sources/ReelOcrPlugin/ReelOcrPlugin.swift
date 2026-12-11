import Foundation
import Capacitor
import Vision
import UIKit

/// Reads the text in a picture with Apple's on-device Vision framework. Nothing leaves the phone.
@objc(ReelOcrPlugin)
public class ReelOcrPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ReelOcrPlugin"
    public let jsName = "ReelOcr"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "detect", returnType: CAPPluginReturnPromise)
    ]

    @objc func detect(_ call: CAPPluginCall) {
        guard let b64 = call.getString("base64"), let data = Data(base64Encoded: b64),
              let img = UIImage(data: data), let cg = img.cgImage else {
            call.reject("No picture")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let req = VNRecognizeTextRequest { request, error in
                if let error = error { call.reject(error.localizedDescription); return }
                var lines: [[String: Any]] = []
                for case let o as VNRecognizedTextObservation in (request.results ?? []) {
                    guard let best = o.topCandidates(1).first else { continue }
                    let bb = o.boundingBox
                    lines.append(["text": best.string, "conf": best.confidence,
                                  "x": bb.origin.x, "y": 1 - bb.origin.y - bb.size.height,
                                  "w": bb.size.width, "h": bb.size.height])
                }
                call.resolve(["lines": lines])
            }
            req.recognitionLevel = .accurate
            req.usesLanguageCorrection = true
            do { try VNImageRequestHandler(cgImage: cg, options: [:]).perform([req]) }
            catch { call.reject(error.localizedDescription) }
        }
    }
}
