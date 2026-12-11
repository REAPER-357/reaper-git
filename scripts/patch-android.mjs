import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const androidDir = path.join(root, "android");

if (!fs.existsSync(androidDir)) {
  console.log("[patch-android] android/ directory not found. Run `npm run android:add` first.");
  process.exit(0);
}

// 1. Patch AndroidManifest.xml
const manifestPath = path.join(androidDir, "app", "src", "main", "AndroidManifest.xml");
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf8");

  const permissions = [
    '<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />'
  ];

  for (const perm of permissions) {
    if (!manifest.includes(perm)) {
      manifest = manifest.replace("<application", `${perm}\n    <application`);
    }
  }

  // Android 11+ queries block for opening external HTTPS links in Firefox / default browser
  const queriesBlock = `    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="http" />
        </intent>
    </queries>`;

  if (!manifest.includes("<queries>")) {
    manifest = manifest.replace("</manifest>", `${queriesBlock}\n</manifest>`);
  }

  fs.writeFileSync(manifestPath, manifest, "utf8");
  console.log("[patch-android] Patched AndroidManifest.xml");
}

// 2. Patch MainActivity.java so external https:// links open in Firefox / system browser
const javaBase = path.join(androidDir, "app", "src", "main", "java");
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === "MainActivity.java") {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(javaBase);
if (mainActivityPath) {
  const pkgLine = fs
    .readFileSync(mainActivityPath, "utf8")
    .split("\n")
    .find((l) => l.startsWith("package "));

  const customMainActivity = `${pkgLine || "package com.reaper357.reapergit;"}

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().setWebViewClient(new BridgeWebViewClient(this.bridge) {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    String host = uri.getHost();
                    if (host != null && !host.equals("localhost") && !host.equals("127.0.0.1")) {
                        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                        return true;
                    }
                    return super.shouldOverrideUrlLoading(view, request);
                }
            });
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, customMainActivity, "utf8");
  console.log("[patch-android] Patched MainActivity.java for external browser routing");
}

// 3. Copy www/assets/icon.png into Android launcher mipmap folders if present
const sourceIcon = path.join(root, "www", "assets", "icon.png");
const resDir = path.join(androidDir, "app", "src", "main", "res");
if (fs.existsSync(sourceIcon) && fs.existsSync(resDir)) {
  const mipmaps = [
    "mipmap-mdpi",
    "mipmap-hdpi",
    "mipmap-xhdpi",
    "mipmap-xxhdpi",
    "mipmap-xxxhdpi"
  ];
  for (const folder of mipmaps) {
    const targetDir = path.join(resDir, folder);
    if (fs.existsSync(targetDir)) {
      fs.copyFileSync(sourceIcon, path.join(targetDir, "ic_launcher.png"));
      fs.copyFileSync(sourceIcon, path.join(targetDir, "ic_launcher_round.png"));
      fs.copyFileSync(sourceIcon, path.join(targetDir, "ic_launcher_foreground.png"));
    }
  }
  console.log("[patch-android] Copied www/assets/icon.png to Android launcher mipmaps");
} else {
  console.log("[patch-android] Note: www/assets/icon.png not found yet; skipped mipmap copy.");
}
