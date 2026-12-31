# myUSCIS JSON Viewer

非官方 Tampermonkey 脚本，界面为中文。v0.3.0 按脱敏示例开发，已通过 Chrome 离线模拟测试，尚未在真实 myUSCIS 账户内验证。与 USCIS 无隶属关系。

## 离线试用

解压整个项目，用浏览器打开 [tests/demo.html](tests/demo.html)。看到 PASS 即表示基本测试通过。分别点击 I-485 和 I-485J 的 **Case Actions** 旁的 **Case API**，可查看不同案件的结果。演示页只使用虚构数据，请勿输入真实收据号。

## 安装与使用

1. 在 Tampermonkey 中新建脚本，用 [myuscis.user.js](myuscis.user.js) 的全部内容替换模板并保存。
2. 登录 myUSCIS，刷新路径以 `https://my.uscis.gov/account/` 开头的案件页，等待案件加载完成。
3. 点击对应案件 **Case Actions** 旁的 **Case API**，即可在该案下方读取和展开详情。再次点击收起。切换案件会清除上一个结果，若响应中的收据号与所选案件不一致，脚本会停止显示。页面加载或刷新时不会自动查询。
4. 如果页面布局不同或无法唯一识别案件，请点击右下角 **Case API**。脚本从页面可见文字中查找连续的 3 个英文字母和 10 位数字。只有一个匹配时自动填入，多个匹配时点击输入框选择。识别不到时手动输入自己的收据号。
   核对后点击 **读取**。两个入口均通过当前登录会话请求一次 `GET /account/case-service/api/cases/{receiptNumber}`。出现登录错误时请先回到官方页面检查会话。
5. 点击任一事件查看原始字段。展开 **完整 JSON** 可搜索字段或值，最多高亮前 1000 处。复制按钮复制整份格式化响应，包括身份信息。按 Esc 或点击关闭清空面板，已复制到系统剪贴板的内容仍会保留。

## 时间与代码

事件按 eventTimestamp 降序排列，缺失时依次使用 eventDateTime、createdAtTimestamp、createdAt。同码或同一时间的事件不合并。日期和时区保留原文，Z 表示 UTC。通知优先展示 appointmentDateTime，其次展示 generationDate。完整 JSON 保留返回顺序和数字原文。

内置 40 个 [NIEM 5.0 同名代码](https://niem.github.io/model/5.0/scr/BenefitDocumentStatusCategoryCodeSimpleType/) 的中文参考释义。NIEM 描述的是福利文件状态，未核实与当前 myUSCIS eventCode 等价。未收录的代码原样显示。请以 USCIS 官方通知为准，勿依据次数或时间差推断审批结果。

## 隐私与开发

脚本只发起同源 GET，不跟随重定向，不轮询，不写入本地存储，无第三方依赖。页面脚本仍可能读取面板内容。请在共享屏幕或切换账户前关闭面板。请勿在 issue、截图、提交或测试中包含真实案件信息、登录凭据或网络抓包。

修改脚本后刷新演示页。[测试](tests/check.js) 覆盖单案和多案识别、并案入口、切换时的延迟响应、收据号不一致、请求路径、毫秒排序、未知代码、通知、搜索、错误响应、长数字和关闭清空。新增释义请附可核查的来源。公开发布前请确认真实页面兼容性并选定许可证。
