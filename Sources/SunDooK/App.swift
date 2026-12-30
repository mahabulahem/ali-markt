import SwiftUI
import LocalAuthentication

let brand = Color(red: 1, green: 0.84, blue: 0.04)

@main
struct SunDooKApp: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var lock = Lock()

    var body: some Scene {
        WindowGroup {
            ZStack {
                brand.ignoresSafeArea()
                WebView().ignoresSafeArea()
                if lock.locked { LockView(lock: lock) }
            }
            .onChange(of: phase, initial: true) { _, p in
                if p == .background { lock.leave() }
                if p == .active { lock.enter() }
            }
        }
    }
}

/// Asks for Face ID, Touch ID or the phone's passcode at launch and after a minute away.
@MainActor
final class Lock: ObservableObject {
    @Published var locked = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)
    private var left: Date?
    private var asking = false

    func leave() {
        if left == nil { left = Date() }
    }

    func enter() {
        if let left, Date().timeIntervalSince(left) > 60 {
            locked = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)
        }
        left = nil
        ask()
    }

    func ask() {
        guard locked, !asking else { return }
        asking = true
        Task {
            let ok = try? await LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "افتح صندوق")
            asking = false
            if ok == true { locked = false }
        }
    }
}

struct LockView: View {
    let lock: Lock

    var body: some View {
        ZStack {
            brand.ignoresSafeArea()
            VStack(spacing: 24) {
                Image(systemName: "lock.fill").font(.system(size: 48))
                Button("فتح التطبيق") { lock.ask() }
                    .font(.title3.bold())
                    .padding(.horizontal, 32).padding(.vertical, 14)
                    .background(.black, in: Capsule())
                    .foregroundStyle(brand)
            }
            .foregroundStyle(.black)
        }
    }
}
