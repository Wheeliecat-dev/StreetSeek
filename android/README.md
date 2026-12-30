# StreetSeek for Android

The app is a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity): it shows
https://streetseek.app full screen in Chrome. A change to the site is a change to the app, so only changes in this
folder need an update on Google Play.

## Build

GitHub builds the app at every change of this folder on `main`, and by hand under Actions, Android app, Run workflow.
The result, `streetseek-android`, holds a bundle for Google Play (`.aab`) and an app to try on a phone (`.apk`).

Google Play only takes a bundle that is signed with your upload key. Make the key once and keep a copy somewhere safe:

    keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000

Then add two repository secrets on GitHub (Settings, Secrets and variables, Actions). Never commit the key.

- `ANDROID_KEYSTORE_BASE64`: the file as text. In PowerShell, this copies it:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\upload.jks")) | Set-Clipboard`
- `ANDROID_KEYSTORE_PASSWORD`: the password you chose

## Prove that the app and the site belong together

Without this proof Chrome shows an address bar above the game. After the first upload, Google Play Console shows the
SHA-256 fingerprint of the **app signing key**, which is not your upload key. Put it in
`public/.well-known/assetlinks.json` and deploy the site:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "app.streetseek",
    "sha256_cert_fingerprints": ["AA:BB:..."]
  }
}]
```

The debug app is signed with another key, so it always shows the address bar.

## Payments

`IN_ANDROID_APP` in `src/lib/androidApp.ts` tells whether the site runs in the app. The donation links hide there.
Anything digital that is sold in the app has to go through Google Play. For that:

1. Add `com.google.androidbrowserhelper:billing` to `app/build.gradle`, with its payment activity, payment service and
   a `DigitalGoodsRequestHandler` in the manifest and a delegation service.
2. Make the products in Play Console, and look up their prices on the site with the Digital Goods API.
3. Buy with the Payment Request API, and let a server check the purchase with Google before the player gets anything.

## Icons

`node scripts/build-icons.mjs` draws the icons of the site and of the app.
