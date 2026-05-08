// @ts-check
const { withAndroidManifest, withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

/**
 * Expo config plugin for WaAutoSender.
 * 1. Copies accessibility_service_config.xml and strings into the main app res/
 * 2. Explicitly injects the AccessibilityService, receivers, and permissions
 *    into the main AndroidManifest.xml.
 */
const withWaAutoSender = (config) => {
  // Step 1: Copy res files from the module into the main app's android/app/src/main/res/
  config = withDangerousMod(config, [
    "android",
    (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot;
      const platformProjectRoot = cfg.modRequest.platformProjectRoot;

      // Destination directories
      const destXmlDir = path.join(
        platformProjectRoot,
        "app/src/main/res/xml"
      );
      const destValuesDir = path.join(
        platformProjectRoot,
        "app/src/main/res/values"
      );

      fs.mkdirSync(destXmlDir, { recursive: true });
      fs.mkdirSync(destValuesDir, { recursive: true });

      // Source: module's res files
      const moduleResDir = path.join(
        projectRoot,
        "modules/wa-auto-sender/android/src/main/res"
      );

      // Copy accessibility_service_config.xml
      const srcConfig = path.join(moduleResDir, "xml/accessibility_service_config.xml");
      const destConfig = path.join(destXmlDir, "accessibility_service_config.xml");
      if (fs.existsSync(srcConfig)) {
        fs.copyFileSync(srcConfig, destConfig);
      }

      // Copy strings.xml content — merge with existing or write new file
      const srcStrings = path.join(moduleResDir, "values/strings.xml");
      const destStrings = path.join(destValuesDir, "wa_auto_sender_strings.xml");
      if (fs.existsSync(srcStrings)) {
        fs.copyFileSync(srcStrings, destStrings);
      }

      return cfg;
    },
  ]);

  // Step 2: Inject into AndroidManifest.xml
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
