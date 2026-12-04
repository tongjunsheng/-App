# 装到 iPhone 上

这个文件夹里的东西已经不是原来那个「必须开 Python 才能跑」的网页了。它现在是**一个纯前端离线 App**：词库、进度全存在手机里，发音用 iPhone 自带语音，不需要电脑、不需要联网。

装法有两条路，按你的需求挑：

| 方案 | 花多久 | 会不会 7 天过期 | 适合 |
|---|---|---|---|
| **A. 添加到主屏幕**（推荐先做） | 5 分钟 | 不会 | 想马上用起来 |
| **B. 打包成 .ipa 真机安装** | 1–2 小时 | 免费账号会 | 必须要一个真正的 App |

---

# 方案 A：添加到主屏幕（最快，效果和 App 一样）

### 1. 电脑上启动服务

双击 **`启动手机版.bat`**，会弹一个黑窗口，里面写着：

```
电脑上打开：http://127.0.0.1:8778
手机上打开：http://192.168.1.x:8778
```

**这个窗口别关**，关了手机就打不开页面了。

### 2. 手机连同一个 WiFi

iPhone 打开 **Safari**（必须是 Safari，微信/QQ/抖音里点开的不行），地址栏输入黑窗口里那行 `http://192.168.x.x:8778`。

### 3. 添加到主屏幕

Safari 底部 **分享按钮**（方框带向上箭头）→ 往下找 **「添加到主屏幕」** → 右上角「添加」。

### 4. 完事

桌面上出现「单词卡」图标，点开是**全屏、没有地址栏**的，跟装了 App 一样。第一次进去点「词库」→「内置词包」→ 点「故宫导游词 245 条」，立刻就能开始背。

> ⚠️ 两个坑：
> - **电脑关机/关窗口 = 手机打不开**。因为页面要从电脑上取。想彻底脱离电脑，见下面的「想要真正离线」。
> - **数据跟地址绑定**。局域网地址下的进度，和以后换成公网地址后的进度是两套。换地址前先在「进度」页点「导出备份」。

### 想要真正离线（不依赖电脑）

把整个 `单词卡App` 文件夹传到任意一个免费静态托管（GitHub Pages、Netlify Drop、Vercel 都行），拿到 https 地址，用 Safari 打开再「添加到主屏幕」。这时 Service Worker 才会生效，**装一次之后断网也能用、电脑关机也能用**。

---

# 方案 B：打包成 .ipa 装进 iPhone

### 先说清楚三件事

1. **Windows 上编译不出 iOS 程序**。必须用 macOS + Xcode。绕过办法是借 GitHub 提供的免费 macOS 云主机跑编译。
2. **GitHub Desktop 本身不能编译**，它只是 git 客户端。它负责把代码推上去，编译交给 GitHub Actions。
3. **编译出来的 ipa 是未签名的，装不进手机**。要用 Sideloadly + 你的 Apple ID 签一次名。免费账号签出来的 App **7 天过期**，到期重签一次；同时最多装 3 个。

### 步骤

**① 推代码**

**① 登录 + 把文件夹加进 GitHub Desktop**

这个 `单词卡App` 文件夹**已经初始化成 git 仓库了**（分支 `main`），不用再走「New repository」。

1. 打开 GitHub Desktop → `File → Options → Accounts → Sign in`，登录 GitHub（没账号就先去 github.com 注册一个，免费）
2. `File → Add Local Repository` → 选 `C:\Users\17394\Doubao\chats\2026-12-02\new-chat\单词卡App`
3. 左侧会出现一堆待提交文件。左下角 **Summary** 随便写一句（比如 `first commit`）→ 点 **Commit to main**
4. 上方点 **Publish repository** → 想私有就勾上 `Keep this code private` → Publish

**② 云端编译**

1. 仓库网页 → 顶部 **Actions** 标签
2. **第一次进这个页面，GitHub 会让你先启用工作流**：点 `I understand my workflows, go ahead and enable them`（这一步不点，永远不会自动跑）
3. 左边栏点 **「打包 iOS ipa」** → 右边 `Run workflow` 下拉 → 绿色 `Run workflow` 按钮
4. 等 6–12 分钟（第一次要装 CocoaPods 依赖，慢一点正常），列表里出现绿勾
5. 点进那次运行 → 页面最下面 **Artifacts** → 下载 `dancika-ipa.zip` → 解压得到 **`dancika-unsigned.ipa`**

**③ 签名装到手机（Sideloadly）**

> 你这台机器 `LOCALAPPDATA\Programs` 里没找到 Sideloadly 的安装目录，但那个文件夹里有 `sideloadlydaemon.log`，说明你跑过绿色版/便携版。找不到 exe 就去 [sideloadly.io](https://sideloadly.io) 重新下。

1. iPhone 用数据线连电脑，解锁，弹「信任此电脑」点信任
2. 打开 Sideloadly，顶部 `IPA` 选刚解压的 `dancika-unsigned.ipa`
3. `Apple ID` 填你的 Apple ID（`iDevice` 那栏会自动识别出你的 iPhone）
4. 点 `Start`，会要 Apple ID 密码
   - 开了双重认证的，这里要填 **App 专用密码**，不是登录密码：先在 iPhone/电脑浏览器打开 appleid.apple.com → 登录 → 「登录与安全」→「App 专用密码」→ 生成一串 `xxxx-xxxx-xxxx-xxxx`，贴进去
5. 装完后在 iPhone：**设置 → 通用 → VPN与设备管理 → 开发者App → 点你的 Apple ID → 信任**
   不点这一步，App 点开会闪退

**④ 7 天后过期怎么办**

免费 Apple ID 签的 App 有效期 7 天，到期点开提示「无法验证 App」。这时**不用重新编译**，ipa 留着，重做第 ③ 步（Sideloadly 里 Reinstall 一下）就行。想免掉这个麻烦，就买 99 美元/年的 Apple Developer Program，签一次管一年。

### 已经替你踩掉的坑

| 坑 | 处理 |
|---|---|
| Capacitor 版本对不上，`npm install` 报 ERESOLVE | 已锁定 `@capacitor/* 7.6.11` + TTS 插件 `6.1.0`（peer 要求 ≥7.0.0），本地 dry-run 通过，94 个包无冲突 |
| 云端机器缺 Xcode / CocoaPods | 用 `macos-latest`，两者都自带 |
| 编译时要求签名证书，没证书直接失败 | 编译参数里加了 `CODE_SIGNING_ALLOWED=NO`，产出**未签名包**，签名交给 Sideloadly |
| Capacitor 7 可能生成 `.xcodeproj` 而不是 `.xcworkspace` | 脚本里自动判断，两种都能编 |
| 打包 ipa 的目录结构错了导致装不上 | 标准 `Payload/App.app` 打包，并打印压缩包内容自检 |
| `node_modules`、`www`、`ios` 被一起推到仓库 | `.gitignore` 已排除 |

### 想改 App 名字 / 包名

改 `capacitor.config.json`：

```json
{
  "appId": "com.tongjunsheng.dancika",
  "appName": "单词卡"
}
```

`appId` 要全球唯一，建议「域名倒写.项目名」。改完 Desktop 里提交一次，Actions 会自动重跑出包。

---

# 两个方案都能用的功能

- **背单词**：看中文写英文，答对进下一档，答错当天重来；90 秒内同一个词不重复出现
- **间隔重复**：答对一次隔 0 天 → 再对隔 1 天 → 2 天 → 4 天……最多 60 天
- **发音**：点 🔊 听，用的是 iPhone 系统语音，不花流量
- **内置 5 个词包**：旅游出行 / 商务职场 / 日常生活 / 餐饮美食 / 故宫导游词 245 条
- **导入自己的词表**：CSV / TXT，`单词,释义` 一行一个
- **进度统计**：总量、已开课、待巩固、连续打卡、正确率
- **备份**：进度页「导出备份」存成 json，「恢复备份」读回来

---

# 常见问题

**手机上打不开那个 192.168 地址？**
依次检查：手机和电脑是不是同一个 WiFi；Windows 防火墙弹窗是不是点了「允许」；黑窗口还开着没。

**发音没声音？**
iPhone 侧面静音开关打开时，网页语音也会被静音，拨回来。另外「设置 → 辅助功能 → 朗读内容 → 声音 → 英语」里下载一个增强语音（如 Ava、Samantha），回来在 App 的「设置 → 音色」里选它，会明显好听。

**Excel 词表导不进去？**
这个版本不带 Excel 解析（为了能离线单文件跑）。在 Excel 里「另存为 → CSV UTF-8」，再导入。

**大模型讲解点不动？**
那是可选功能。在「设置」里填 DeepSeek 的 Key。浏览器直接调接口可能被跨域拦，报错的话换成支持跨域的接口地址，或者干脆不用它。

---

## 想要"真人声"：开大模型语音合成（v3.4 新增）

系统语音（AVSpeechSynthesizer）是离线 TTS，怎么调都是机器腔。要接近原来 edge-tts 那种自然度，就得让 App 联网调大模型语音合成接口。v3.4 内置了 OpenAI 兼容的 `/audio/speech` 客户端，默认对接硅基流动（注册送额度，最省事）。

**开通步骤**

1. 打开 siliconflow.cn 注册，控制台「API 密钥」新建一个，复制 `sk-` 开头的 Key。
2. iPhone 打开单词卡 →「设置 → AI 语音（大模型合成）」。
3. 发音引擎选「大模型语音」。接口地址、模型、音色都已经填好默认值，只填 API Key。
4. 点「试听一句」。听到真人声就点「保存」。

**默认参数与可换项**

| 字段 | 默认值 | 说明 |
|---|---|---|
| 接口地址 | `https://api.siliconflow.cn/v1` | 填到 `/v1` 为止，代码自动拼 `/audio/speech` |
| 模型 | `FunAudioLLM/CosyVoice2-0.5B` | 也可换 `fishaudio/fish-speech-1.5` |
| 音色 | `FunAudioLLM/CosyVoice2-0.5B:alex` | 格式固定为「模型名:音色名」，冒号前必须和模型一致 |

八个预置音色，把冒号后面换掉即可：

- 男声：alex 沉稳、benjamin 低沉、charles 磁性、david 欢快
- 女声：anna 沉稳、bella 激情、claire 温柔、diana 欢快

**行为说明**

- 每张卡切出来时会**提前合成**下一句，点喇叭基本是秒响。
- 同一句只合成一次，之后走本地缓存（内存，最多 80 句，App 重启清空）。
- 合成失败（Key 错、欠费、断网、接口变动）会**自动退回系统语音**，不会卡死；「设置 → 发音诊断」里会写清失败原因和 HTTP 状态码。
- 隐私边界：开 AI 语音后，只有被朗读的那一个单词/短语会发到语音接口；词库和进度仍然只在手机本地。
- 费用：一个单词约十几个字符，按字符计费，几百个词的成本基本可以忽略。

**为什么不会报跨域**

原生壳里开了 `CapacitorHttp`（见 `capacitor.config.json`），网络请求由 iOS 原生发出，不走浏览器的 CORS 检查。所以网页版（方案 A）调这个接口大概率会被跨域拦，只有装成 App（方案 B）才稳。

**没声音的排查顺序**

1. 「设置 → 发音诊断」看「引擎」：显示「大模型语音」说明配置生效；显示「系统语音」说明 Key 没填或引擎没切。
2. 看「上次」那行：`⏳ 正在请求`卡住 = 网络被墙/接口地址错；`❌ HTTP 401` = Key 错；`❌ HTTP 402/403` = 额度用完；`❌ 接口返回 JSON` = 模型或音色名写错。
3. 都正常但还是没声：iPhone 侧边静音开关、音量、以及是否连了蓝牙耳机。
