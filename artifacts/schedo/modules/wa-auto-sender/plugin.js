// @ts-check
const { withAndroidManifest, withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

// Embedded XML content — no file copy needed
const ACCESSIBILITY_SERVICE_CONFIG_XML = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
  android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged"
  android:accessibilityFeedbackType="feedbackGeneric"
  android:accessibilityFlags="flagDefault|flagReportViewIds|flagRequestEnhancedWebAccessibility"
  android:canPerformGestures="true"
  android:canRetrieveWindowContent="true"
  android:description="@string/wa_auto_sender_description"
  android:notificationTimeout="100"
  android:packageNames="com.whatsapp,com.whatsapp.w4b" />
`;

const WA_STRINGS_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="wa_auto_sender_description">يستخدم تطبيق رسالة خدمة إمكانية الوصول لإرسال رسائل واتساب تلقائياً في الوقت المحدد. لا يقرأ التطبيق أي رسائل واتساب الخاصة بك.</string>
</resources>
`;

/**
 * Expo config plugin for WaAutoSender.
 * 1. Writes accessibility_service_config.xml and string resources directly
 *    into the generated android/app/src/main/res/ directories.
 * 2. Injects the AccessibilityService, receivers, and permissions into
 *    the main AndroidManifest.xml.
 */
const withWaAutoSender = (config) => {
  // Step 1: Write resource files into the generated android project
  config = withDangerousMod(config, [
    "android",
    (cfg) => {
      const platformProjectRoot = cfg.modRequest.platformProjectRoot;

      const xmlDir = path.join(platformProjectRoot, "app/src/main/res/xml");
      const valuesDir = path.join(platformProjectRoot, "app/src/main/res/values");

      fs.mkdirSync(xmlDir, { recursive: true });
      fs.mkdirSync(valuesDir, { recursive: true });

      fs.writeFileSync(
        path.join(xmlDir, "accessibility_service_config.xml"),
        ACCESSIBILITY_SERVICE_CONFIG_XML,
        "utf8"
      );

      fs.writeFileSync(
        path.join(valuesDir, "wa_auto_sender_strings.xml"),
        WA_STRINGS_XML,
        "utf8"
      );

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
      (r) => r.$?.["android:name"] === "expo.modules.waautosender.BootReceiver"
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
              { $: { "android:name": "android.intent.action.MY_PACKAGE_REPLACED" } },
            ],
          },
        ],
      });
    }

    // ── Accessibility Service ─────────────────────────────────────────────────
    if (!mainApp.service) mainApp.service = [];

    const hasService = mainApp.service.some(
      (s) =>
        s.$?.["android:name"] === "expo.modules.waautosender.WaAutoSendService"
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
