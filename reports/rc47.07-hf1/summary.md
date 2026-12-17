# RC47.07-HF1 — Browser acceptance CSP compatibility

User Windows run: frozen integrity 60/60, lock verification and Playwright 1.66.0 installation passed; five-player browser test interrupted at game-start wait_for_function due to CSP blocking string eval. Replaced all three wait_for_function calls in browser-acceptance.py with locator assertions or Python polling of data-config. CSP and application files unchanged. Python AST parse passed; CI and React contract tests 19/19 passed; frozen integrity 60/60 and lock verifier passed. Live browser rerun pending on Windows. No formal gate closed. Keep package version RC47.07 to preserve built artifact identity; hotfix applies only to harness.

