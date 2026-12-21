// Run once per sync, after Capacitor has generated the iOS shell.
const fs = require("node:fs"), path = require("node:path");
if (process.env.CAPACITOR_PLATFORM_NAME && process.env.CAPACITOR_PLATFORM_NAME !== 'ios') process.exit(0);
const root = path.resolve(__dirname, '..', 'ios', 'App', 'App');
const swift = path.join(root, 'AppDelegate.swift'), plist = path.join(root,'Info.plist');
let src = fs.readFileSync(swift, 'utf8');
if (!src.includes('// YIXUE_GUIDE')) {
  const onActive = /func applicationDidBecomeActive\([^)]*\)\s*\{/;
  if(!onActive.test(src)) throw Error('Missing applicationDidBecomeActive in iOS app');
  const hook = '\n        if #available(iOS 14.0, *) { GuideBridge.install(self.window?.rootViewController) }\n';
  src = src.replace(onActive, m => m + hook);
  src += '\n// YIXUE_GUIDE\nimport ObjectiveC\n' + fs.readFileSync(path.join(__dirname,'GuideBridge.swift'),'utf8')+'\n';
  fs.writeFileSync(swift, src);
}
let info = fs.readFileSync(plist,'utf8');
if (!info.includes('NSMicrophoneUsageDescription')) {
  if(!/<\/dict>\s*<\/plist>/.test(info))throw Error('Info.plist format changed');
  info = info.replace(/<\/dict>\s*<\/plist>/,
    '<key>NSMicrophoneUsageDescription</key>\n<string>在您点击录音后，用于回听英语跟读和脱稿讲解。录音不上传。</string>\n</dict>\n</plist>');
}
const version = require('../package.json').version;
info = info.replace(/(<key>CFBundleShortVersionString<\/key>\s*<string>)[^<]*/,(_,start)=>start+version);
fs.writeFileSync(plist,info);
console.log('Guide bridge, version and recording permission ready.');
