package app.streetseek;

import android.net.Uri;

import androidx.browser.customtabs.CustomTabsClient;

import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

/** Opens the site full screen in Chrome. */
public class MainActivity extends LauncherActivity {
    /** Tells the site that it runs in the app, also when a link opened it. See src/lib/androidApp.ts. */
    @Override
    protected Uri getLaunchingUrl() {
        Uri url = super.getLaunchingUrl();
        if (url.getQueryParameter("app") != null) return url;
        return url.buildUpon().appendQueryParameter("app", "android").build();
    }

    /** Without a browser that can show the site, the app shows it itself. Google sign-in does not work there. */
    @Override
    protected TwaLauncher.FallbackStrategy getFallbackStrategy() {
        if (CustomTabsClient.getPackageName(this, null) != null) return super.getFallbackStrategy();
        return TwaLauncher.WEBVIEW_FALLBACK_STRATEGY;
    }
}
