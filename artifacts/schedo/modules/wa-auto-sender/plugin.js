// @ts-check
const { withAndroidManifest, withAppBuildGradle } = require("@expo/config-plugins");

/**
 * Expo config plugin for WaAutoSender.
 * Explicitly injects the AccessibilityService declaration and permissions
 * into the main AndroidManifest.xml so they are guaranteed to be present.
 */
const withWaAutoSender = (config) => {
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    const mainApp = manifest.manifest.application?.[0];
    if (!mainApp) return cfg;

    // ── Permissions ──────────────────────────────────────────────────────────
    const permissions = manifest.manifest["uses-permission"] ?? [];
    const needed = [
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.USE_EXACT_ALARM",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.WAKE_LOCK",
      "android.permission.QUERY_ALL_PACKAGES",
      "android.permission.FOREGROUND_SERVICE",
    ];
    for (const perm of needed) {
      const exists = permissions.some((p) => p.$?.["android:name"] === perm);
      if (!exists) {
        permissions.push({ $: { "android:name": perm } });
      }
    }
    manifest.manifest["uses-permission"] = permissions;

    // ── queries (WhatsApp visibility on Android 11+) ──────────────────────────
    if (!manifest.manifest.queries) manifest.manifest.queries = [];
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

    // ── Receivers ────────────────────────────────────────────────────────────
    if (!mainApp.receiver) mainApp.receiver = [];

    const hasSendAlarm = mainApp.receiver.some(
      (r) =>
        r.$?.["android:name"] === "expo.modules.waautosender.SendAlarmReceiver"
    );
    if (!hasSendAlarm) {
      mainApp.receiver.push({
        $: {
          "android:name": "expo.modules.waautosender.SendAlarmReceiver",
          "android:enabled": "true",
          "android:exported": "false",
        },
      });
    }

    const hasBootReceiver = mainApp.receiver.some(
      (r) =>
        r.$?.["android:name"] === "expo.modules.waautosender.BootReceiver"
    );
    if (!hasBootReceiver) {
      mainApp.receiver.push({
        $: {
          "android:name": "expo.modules.waautosender.BootReceiver",
          "android:enabled": "true",
          "android:exported": "true",
        },
        "intent-filter": [
          {
            action: [
              { $: { "android:name": "android.intent.action.BOOT_COMPLETED" } },
              {
                $: {
                  "android:name": "android.intent.action.MY_PACKAGE_REPLACED",
                },
              },
            ],
          },
        ],
      });
    }

    // ── Accessibility Service ─────────────────────────────────────────────────
    if (!mainApp.service) mainApp.service = [];

    const hasService = mainApp.service.some(
      (s) =>
        s.$?.["android:name"] ===
        "expo.modules.waautosender.WaAutoSendService"
    );
    if (!hasService) {
      mainApp.service.push({
        $: {
          "android:name": "expo.modules.waautosender.WaAutoSendService",
          "android:enabled": "true",
          "android:exported": "true",
          "android:isAccessibilityTool": "true",
          "android:label": "رسالة - إرسال تلقائي",
          "android:permission": "android.permission.BIND_ACCESSIBILITY_SERVICE",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name":
                    "android.accessibilityservice.AccessibilityService",
                },
              },
            ],
          },
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.accessibilityservice",
              "android:resource": "@xml/accessibility_service_config",
            },
          },
        ],
      });
    }

    return cfg;
  });

  return config;
};

module.exports = withWaAutoSender;
