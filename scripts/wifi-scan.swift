import Foundation
import CoreWLAN

struct OutNetwork: Codable {
  let ssid: String
  let signal: String?
  let secure: Bool
  let current: Bool
}

struct OutPayload: Codable {
  let networks: [OutNetwork]
  let source: String
}

func resolveSSID(_ network: CWNetwork) -> String? {
  if let ssid = network.ssid, !ssid.isEmpty { return ssid }
  if let data = network.ssidData, let ssid = String(data: data, encoding: .utf8), !ssid.isEmpty {
    return ssid
  }
  return nil
}

func main() {
  guard let iface = CWWiFiClient.shared().interface() else {
    emit(OutPayload(networks: [], source: "no-interface"))
    return
  }

  let currentSSID = iface.ssid()

  do {
    let scanned = try iface.scanForNetworks(withName: nil)
    var best: [String: OutNetwork] = [:]

    for n in scanned {
      guard let ssid = resolveSSID(n) else { continue }
      let rssi = Int(n.rssiValue)
      let secure =
        n.supportsSecurity(.wpa3Personal)
        || n.supportsSecurity(.wpa2Personal)
        || n.supportsSecurity(.wpaPersonal)
        || n.supportsSecurity(.wpa3Enterprise)
        || n.supportsSecurity(.wpa2Enterprise)
        || n.supportsSecurity(.enterprise)

      let candidate = OutNetwork(
        ssid: ssid,
        signal: "\(rssi) dBm",
        secure: secure,
        current: ssid == currentSSID
      )

      if let existing = best[ssid] {
        let old = Int(existing.signal?.replacingOccurrences(of: " dBm", with: "") ?? "-999") ?? -999
        if rssi > old { best[ssid] = candidate }
      } else {
        best[ssid] = candidate
      }
    }

    if let currentSSID, !currentSSID.isEmpty, best[currentSSID] == nil {
      best[currentSSID] = OutNetwork(
        ssid: currentSSID,
        signal: nil,
        secure: true,
        current: true
      )
    }

    let networks = best.values.sorted { a, b in
      if a.current != b.current { return a.current && !b.current }
      let ra = Int(a.signal?.replacingOccurrences(of: " dBm", with: "") ?? "-999") ?? -999
      let rb = Int(b.signal?.replacingOccurrences(of: " dBm", with: "") ?? "-999") ?? -999
      if ra != rb { return ra > rb }
      return a.ssid.localizedCaseInsensitiveCompare(b.ssid) == .orderedAscending
    }

    emit(OutPayload(networks: networks, source: "nearby-scan"))
  } catch {
    if let currentSSID, !currentSSID.isEmpty {
      emit(
        OutPayload(
          networks: [
            OutNetwork(ssid: currentSSID, signal: nil, secure: true, current: true)
          ],
          source: "current-only"
        )
      )
    } else {
      emit(OutPayload(networks: [], source: "scan-failed"))
    }
  }
}

func emit(_ payload: OutPayload) {
  let encoder = JSONEncoder()
  if let data = try? encoder.encode(payload),
     let str = String(data: data, encoding: .utf8)
  {
    print(str)
  }
}

main()
