# myUSCIS Viewer

[English installation guide](docs/README.en.md) · [更新记录](CHANGELOG.md) · [离线试用](#离线试用)

在 myUSCIS 的每个案件旁增加 **Case API**。查阅事件发生和录入时间、通知、补件、关联案件及完整 JSON。中文界面，免费，无需配置 API 密钥。

> 非官方社区工具，与 USCIS 无隶属关系。仅使用自己的账户。v0.4.0 已通过模拟页面测试，尚未在真实账户验证。请以 USCIS 正式通知为准。

**已装好 Tampermonkey？** [点击安装或下载最新版脚本](https://github.com/hyy369/myuscis-viewer/releases/latest/download/myuscis.user.js)。如浏览器直接下载文件，用文本编辑器打开，按下方手动安装步骤操作。私有仓库需要先登录有权限的 GitHub 账号。

## 第一次安装

1. **安装浏览器扩展。** 用电脑打开 [Tampermonkey 官网](https://www.tampermonkey.net/)，选择你正在用的浏览器，点击 **Download**，在扩展商店确认安装。
2. **允许脚本运行。** Chrome 在地址栏输入 `chrome://extensions`，Edge 输入 `edge://extensions`。找到 Tampermonkey → 详情 → 打开 **允许用户脚本 / Allow User Scripts**。旧版没有此开关时，查看[官方权限说明](https://www.tampermonkey.net/faq.php?ext=iikm&q=Q209)。Firefox 可跳过此步。
3. **安装脚本。** 打开 [myuscis.user.js](src/myuscis.user.js)，在 GitHub 文件页点击 **Raw**。出现 Tampermonkey 确认页后，核对名称为 **myUSCIS JSON Viewer (unofficial)**，点击 **安装 / Install**。如果看到一整页代码，请用下方手动安装方法。
4. **查看案件。** 登录 [myUSCIS](https://my.uscis.gov/)，打开 **Your Cases**，刷新一次。点击某个 **Case Actions** 旁的 **Case API**。看到表格类型、收据号和时间线就成功了。

### 手动安装或从旧版升级

1. 打开 [脚本文件](src/myuscis.user.js)，复制全部代码，第一行应为 `// ==UserScript==`。ZIP 用户请先解压，用文本编辑器打开该文件。
2. 点击浏览器工具栏的拼图图标 → Tampermonkey → **添加新脚本 / Create a new script**。升级时从管理面板打开已有脚本。
3. 全选编辑器中的原有内容，粘贴代码替换。Mac 按 **⌘S**，Windows 按 **Ctrl+S** 保存。确认管理面板中只启用一个副本，再刷新案件页面。

## 界面预览

![离线示例，所有案件资料均为虚构](docs/preview.png)

## 怎么用

| 想看什么 | 操作 |
| --- | --- |
| 单个案件 | 点击案件旁的 **Case API**。如没有按钮，点右下角 **Case API**，输入 3 个字母和 10 位数字的收据号，再点击 **读取**。 |
| 全部案件 | **刷新全部** 按顺序读取页面上已识别的案件，点击尾号切换结果。**自动读取全部** 默认关闭，启用后新识别的案件会自动读取一次。没有定时轮询。 |
| 发生与录入时间 | 从 UTC、本地、美国中部时区中选择。纯日期保持不变。时间线按发生时间倒序，缺失时使用录入时间，同码事件逐条保留。 |
| 官网记录 | 在原页面打开 Case Status 或 Case History，再展开 **官网记录**。只读取当前已加载的标题和表格，不自动切换标签。 |
| 完整数据 | 展开 **案件字段** 或 **完整 JSON**。搜索字段名或值，最多高亮 1000 处。复制按钮会复制全部格式化 JSON，包括个人信息。 |
| 清除数据 | 点击 **关闭并清空** 取消读取并清空当前面板和批量结果。已复制到系统剪贴板的内容需要自行清除。 |

### 怎么理解提示

- **可能的 Silent Update** 表示案件更新时间晚于可比较的最新事件时间戳。缺少事件时间戳时尝试用录入时间。一次查询无法还原历次更新，也无法证明有人审阅、批准或拒绝了案件。
- **事件代码** 优先展示接口给出的描述。其余参考 [NIEM 5.0 的同名代码](https://niem.github.io/model/5.0/scr/BenefitDocumentStatusCategoryCodeSimpleType/)，未确认与当前接口等价。未知代码保留原文。

## 常见问题

- **没有按钮**　确认网址以 `https://my.uscis.gov/account/` 开头，在扩展菜单检查脚本及站点访问权限，刷新页面。仍无入口时请确认已完成安装第 2 步。
- **登录失效或 401**　重新登录后刷新。**403** 请核对账户和收据号。**429** 请暂停请求，稍后重试。**收据号不一致** 时脚本会阻止展示。
- **想要停用或卸载**　先取消勾选自动读取，再打开 Tampermonkey 管理面板，关闭脚本开关或点击垃圾桶，刷新页面。

## 隐私

脚本只通过当前登录会话向同一站点发送 GET 请求，不将案件数据发给作者、GitHub 或第三方。只在浏览器本地保存自动读取开关，同一浏览器配置下的其他登录账户也会沿用它。共享设备建议关闭。页面脚本可能读取面板。不要在反馈中附真实数据、截图、Cookie、Token 或 HAR。

## 离线试用

下载源码 ZIP 并解压，双击 [tests/demo.html](tests/demo.html)。页面显示 **PASS** 后，可分别点击两个虚构案件的 Case API。演示页使用本地模拟响应，不需要安装扩展或登录。请勿在演示页输入真实收据号。

## 开发

直接修改 [src/myuscis.user.js](src/myuscis.user.js)，无需构建。刷新演示页运行 [回归测试](tests/check.js)。只使用合成测试数据。发布时更新脚本版本和 [CHANGELOG](CHANGELOG.md)。
