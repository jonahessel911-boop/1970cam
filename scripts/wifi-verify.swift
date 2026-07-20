import Foundation
import CoreWLAN

struct VerifyOut: Codable {
  let ok: Bool
  let reason: String?
  let source: String
  let ssid: String?
}

func emit(_ payload: VerifyOut) {
  let enc = JSONEncoder()
  guard let data = try? enc.encode(payload),
        let str = String(data: data, encoding: .utf8) else {
    fputs("{\"ok\":false,\"reason\":\"encode_error\",\"source\":\"error\"}\n", stdout)
    return
  }
  print(str)
}

func resolveSSID(_ network: CWNetwork) -> String? {
  if let ssid = network.ssid, !ssid.isEmpty { return ssid }
  if let data = network.ssidData, let ssid = String(data: data, encoding: .utf8), !ssid.isEmpty {
    return ssid
  }
  return nil
}

func main() {
  let args = CommandLine.arguments
  guard args.count >= 3 else {
    emit(VerifyOut(ok: false, reason: "invalid_args", source: "error", ssid: nil))
    exit(2)
  }
  let targetSSID = args[1]
  let password = args[2]

  guard let iface = CWWiFiClient.shared().interface() else {
    emit(VerifyOut(ok: false, reason: "no_interface", source: "corewlan", ssid: targetSSID))
    exit(1)
  }

  do {
    let scanned = try iface.scanForNetworks(withName: targetSSID)
    let match = scanned.first { resolveSSID($0) == targetSSID }
      ?? scanned.first { resolveSSID($0)?.caseInsensitiveCompare(targetSSID) == .orderedSame }

    guard let network = match else {
      // Fallback: full scan
      let all = try iface.scanForNetworks(withName: nil)
      guard let found = all.first(where: { resolveSSID($0) == targetSSID }) else {
        emit(VerifyOut(ok: false, reason: "network_not_found", source: "corewlan", ssid: targetSSID))
        exit(0)
      }
      try associate(iface: iface, network: found, password: password, ssid: targetSSID)
      return
    }

    try associate(iface: iface, network: network, password: password, ssid: targetSSID)
  } catch {
    emit(VerifyOut(ok: false, reason: "wrong_password", source: "corewlan", ssid: targetSSID))
  }
}

func associate(iface: CWInterface, network: CWNetwork, password: String, ssid: String) throws {
  do {
    try iface.associate(to: network, password: password)
    emit(VerifyOut(ok: true, reason: nil, source: "corewlan", ssid: ssid))
  } catch {
    // Failed associate usually keeps previous connection
    emit(VerifyOut(ok: false, reason: "wrong_password", source: "corewlan", ssid: ssid))
  }
}

main()
