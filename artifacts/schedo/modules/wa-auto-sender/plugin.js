// @ts-check
const { withAndroidManifest, withAppBuildGradle } = require("@expo/config-plugins");

/**
 * Expo config plugin for WaAutoSender.
 * Adds SCHEDULE_EXACT_ALARM permission and QUERY_ALL_PACKAGES to AndroidManifest.
 * The AccessibilityService and BroadcastReceiver are declared in the module's
 * own AndroidManifest.xml and merged automatically by Gradle.
 */
const withWaAutoSender = (config) => {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    const mainApp = manifest.manifest.application?.[0];
    if (!mainApp) return cfg;

    // Ensure permissions exist
    const permissions = manifest.manifest["uses-permission"] ?? [];
    const needed = [
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.USE_EXACT_ALARM",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.WAKE_LOCK",
      "android.permission.QUERY_ALL_PACKAGES",
    ];
    for (const perm of needed) {
      const exists = permissions.some(
        (p) => p.$?.["android:name"] === perm
      );
      if (!exists) {
        permissions.push({ $: { "android:name": perm } });
      }
    }
    manifest.manifest["uses-permission"] = permissions;

    // Add queries for WhatsApp (Android 11+)
    if (!manifest.manifest.queries) {
      manifest.manifest.queries = [];
    }
    const queries = manifest.manifest.queries;
    const hasWaQuery = queries.some(
      (q) =>
        q.package &&
        q.package.some((p) => p.$?.["android:name"] === "com.whatsapp")
    );
    if (!hasWaQuery) {
      queries.push({
        package: [
          { $: { "android:name": "com.whatsapp" } },
          { $: { "android:name": "com.whatsapp.w4b" } },
        ],
      });
    }

    return cfg;
  });

  return config;
};

module.exports = withWaAutoSender;
