// Config plugin wiring the iOS Live Activity widget extension (H-010).
//
// What it does, idempotently, at `bunx expo prebuild`:
// 1. `Info.plist`: ensures `NSSupportsLiveActivities` (also declared in
//    `app.config.ts`; the plugin is the source of truth post-prebuild).
// 2. App entitlements: ensures the App Group `group.app.prset.mobile`.
// 3. Xcode project: adds the `PRSETWidget` app-extension target (bundle id
//    `app.prset.mobile.widget`) with Sources / Frameworks / Resources phases,
//    links WidgetKit + SwiftUI + ActivityKit, and sets the deployment target
//    (16.2), Swift 5, iPhone-only, Info.plist + entitlements paths. Skipped
//    when a `PRSETWidget` target already exists.
// 4. Dangerous mod: copies the Swift sources from
//    `modules/prset-live-activity/ios/` into `ios/PRSETWidget/` and writes the
//    extension `Info.plist` + `.entitlements` (only when content differs).
//
// No `@bacons/apple-targets`: it would be a new dependency for one target,
// and the `xcode` project object Expo already passes to `withXcodeProject`
// exposes everything needed (see `node_modules/xcode/lib/pbxProject.js`:
// `addTarget`, `addBuildPhase`, `addSourceFile`, `addFramework`,
// `updateBuildProperty`). The structural interface below declares only the
// methods used, so this file stays `strict`-clean without that package.

import type { ConfigPlugin, ExportedConfig } from '@expo/config-plugins';
import {
  withDangerousMod,
  withEntitlementsPlist,
  withInfoPlist,
  withXcodeProject,
} from '@expo/config-plugins';
import fs from 'node:fs';
import path from 'node:path';

export const LIVE_ACTIVITY_APP_GROUP = 'group.app.prset.mobile';
export const LIVE_ACTIVITY_WIDGET_NAME = 'PRSETWidget';
export const LIVE_ACTIVITY_WIDGET_BUNDLE_ID = 'app.prset.mobile.widget';
export const LIVE_ACTIVITY_MODULE_NAME = 'PrsetLiveActivity';

const WIDGET_SWIFT_FILES = [
  'PrsetRestAttributes.swift',
  'PRSETWidgetBundle.swift',
  'PRSETWidgetLiveActivity.swift',
  'PRSETWidgetIntents.swift',
] as const;

const WIDGET_INFO_PLIST_NAME = 'PRSETWidget-Info.plist';
const WIDGET_ENTITLEMENTS_NAME = 'PRSETWidget.entitlements';

/** Structural subset of the `xcode` project object used below. */
interface XcodeProjectLike {
  pbxTargetByName(name: string): { uuid?: string } | null | undefined;
  addTarget(name: string, type: string, subfolder?: string, bundleId?: string): { uuid: string };
  addBuildPhase(
    files: string[],
    type: string,
    comment: string,
    targetUuid: string,
    folderType?: string,
    subfolderPath?: string,
  ): unknown;
  addPbxGroup(filePaths: string[], name: string, pth: string): { uuid: string };
  addSourceFile(pth: string, opt?: { target?: string }, group?: string): unknown;
  addFramework(fpath: string, opt?: { target?: string; link?: boolean; embed?: boolean }): unknown;
  updateBuildProperty(prop: string, value: string, build?: string, targetName?: string): unknown;
}

function widgetInfoPlist(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>fr</string>
  <key>CFBundleDisplayName</key>
  <string>${LIVE_ACTIVITY_WIDGET_NAME}</string>
  <key>CFBundleExecutable</key>
  <string>$(EXECUTABLE_NAME)</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>$(PRODUCT_NAME)</string>
  <key>CFBundlePackageType</key>
  <string>XPC!</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>NSExtension</key>
  <dict>
    <key>NSExtensionPointIdentifier</key>
    <string>com.apple.widgetkit-extension</string>
  </dict>
</dict>
</plist>
`;
}

function widgetEntitlements(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.application-groups</key>
  <array>
    <string>${LIVE_ACTIVITY_APP_GROUP}</string>
  </array>
</dict>
</plist>
`;
}

function writeIfChanged(filePath: string, content: string | Buffer): void {
  let current: Buffer | null = null;
  try {
    current = fs.readFileSync(filePath);
  } catch {
    current = null;
  }
  const next = typeof content === 'string' ? Buffer.from(content, 'utf8') : content;
  if (current !== null && current.equals(next)) return;
  fs.writeFileSync(filePath, next);
}

function withLiveActivityEntitlements(config: ExportedConfig): ExportedConfig {
  return withEntitlementsPlist(config, (config) => {
    const key = 'com.apple.security.application-groups';
    const existing = config.modResults[key];
    const groups: string[] = Array.isArray(existing) ? existing.filter((g): g is string => typeof g === 'string') : [];
    if (!groups.includes(LIVE_ACTIVITY_APP_GROUP)) groups.push(LIVE_ACTIVITY_APP_GROUP);
    config.modResults[key] = groups;
    return config;
  });
}

function withLiveActivityPlist(config: ExportedConfig): ExportedConfig {
  return withInfoPlist(config, (config) => {
    config.modResults.NSSupportsLiveActivities = true;
    return config;
  });
}

function withLiveActivityTarget(config: ExportedConfig): ExportedConfig {
  return withXcodeProject(config, (config) => {
    const proj = config.modResults as unknown as XcodeProjectLike;
    // Idempotent: a previous prebuild already added the target.
    if (proj.pbxTargetByName(LIVE_ACTIVITY_WIDGET_NAME) != null) return config;
    const target = proj.addTarget(
      LIVE_ACTIVITY_WIDGET_NAME,
      'app_extension',
      LIVE_ACTIVITY_WIDGET_NAME,
      LIVE_ACTIVITY_WIDGET_BUNDLE_ID,
    );
    proj.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    proj.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    proj.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);
    const group = proj.addPbxGroup([], LIVE_ACTIVITY_WIDGET_NAME, LIVE_ACTIVITY_WIDGET_NAME);
    for (const file of WIDGET_SWIFT_FILES) {
      proj.addSourceFile(`${LIVE_ACTIVITY_WIDGET_NAME}/${file}`, { target: target.uuid }, group.uuid);
    }
    for (const framework of ['WidgetKit.framework', 'SwiftUI.framework', 'ActivityKit.framework']) {
      proj.addFramework(framework, { target: target.uuid, link: true, embed: false });
    }
    // Values are raw pbxproj strings, hence the embedded quotes.
    proj.updateBuildProperty('IPHONEOS_DEPLOYMENT_TARGET', '"16.2"', undefined, LIVE_ACTIVITY_WIDGET_NAME);
    proj.updateBuildProperty('SWIFT_VERSION', '"5.0"', undefined, LIVE_ACTIVITY_WIDGET_NAME);
    proj.updateBuildProperty('TARGETED_DEVICE_FAMILY', '"1"', undefined, LIVE_ACTIVITY_WIDGET_NAME);
    proj.updateBuildProperty(
      'INFOPLIST_FILE',
      `"${LIVE_ACTIVITY_WIDGET_NAME}/${WIDGET_INFO_PLIST_NAME}"`,
      undefined,
      LIVE_ACTIVITY_WIDGET_NAME,
    );
    proj.updateBuildProperty(
      'CODE_SIGN_ENTITLEMENTS',
      `"${LIVE_ACTIVITY_WIDGET_NAME}/${WIDGET_ENTITLEMENTS_NAME}"`,
      undefined,
      LIVE_ACTIVITY_WIDGET_NAME,
    );
    return config;
  });
}

function withLiveActivityFiles(config: ExportedConfig): ExportedConfig {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const srcDir = path.join(projectRoot, 'modules', 'prset-live-activity', 'ios');
      const dstDir = path.join(config.modRequest.platformProjectRoot, LIVE_ACTIVITY_WIDGET_NAME);
      fs.mkdirSync(dstDir, { recursive: true });
      for (const file of WIDGET_SWIFT_FILES) {
        const content = fs.readFileSync(path.join(srcDir, file));
        writeIfChanged(path.join(dstDir, file), content);
      }
      writeIfChanged(path.join(dstDir, WIDGET_INFO_PLIST_NAME), widgetInfoPlist());
      writeIfChanged(path.join(dstDir, WIDGET_ENTITLEMENTS_NAME), widgetEntitlements());
      return config;
    },
  ]);
}

const withLiveActivity: ConfigPlugin<void> = (config) => {
  config = withLiveActivityPlist(config);
  config = withLiveActivityEntitlements(config);
  config = withLiveActivityTarget(config);
  config = withLiveActivityFiles(config);
  return config;
};

export default withLiveActivity;
