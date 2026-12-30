# SunDooK for iPhone

A native iPhone shell around the live web app (branch `main`), built with [xtool](https://github.com/xtool-org/xtool) on a GitHub macOS runner. It adds a Face ID / passcode lock, the iPhone share sheet for files, printing and an offline page. Web updates appear in it without a new build.

Every push to this branch builds an unsigned `.ipa` and simulator pictures (artifact `iphone`). To put it on a real iPhone it must be signed with an Apple account.
