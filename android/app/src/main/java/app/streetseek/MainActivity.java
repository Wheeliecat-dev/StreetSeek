package app.streetseek;

import android.net.Uri;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Opens the site full screen in Chrome. */
public class MainActivity extends LauncherActivity {
    /** Tells the site that it runs in the app, also when a link opened it. See src/lib/androidApp.ts. */
    @Override
    protected Uri getLaunchingUrl() {
        Uri url = super.getLaunchingUrl();
        if (url.getQueryParameter("app") != null) return url;
        return url.buildUpon().appendQueryParameter("app", "android").build();
    }
}
