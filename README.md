[![重返一中 · 阜阳一中竹园路校区](share-card.jpg)](https://2023011182.github.io/ReturnToNo1/)

<div align="center">
  <h1>重返一中</h1>
  <p>阜阳一中竹园路校区　·　校园探索　·　简体中文　·　Windows 64 位</p>
  <p><strong><a href="https://github.com/2023011182/ReturnToNo1/releases/latest/download/ReturnToNo1-Setup.exe">免费下载最新版</a></strong>　｜　<a href="https://2023011182.github.io/ReturnToNo1/">游戏下载页</a>　｜　<a href="https://2023011182.github.io/ReturnToNo1/play/">横屏试玩</a>　｜　<a href="https://github.com/2023011182/ReturnToNo1/releases/latest">版本说明</a>　｜　<a href="https://2023011182.github.io/ReturnToNo1/campus-poster.jpg">分享海报</a></p>
</div>

从竹园路南门出发，骑车穿过中心广场，去二鉴塘边等一场日落。按 **Y** 翻开校园日历，选一个想回去的日子。

[打开网页试玩版](https://2023011182.github.io/ReturnToNo1/play/)，手机横屏即可探索校园外景和九处全景。首次进入需要联网，主菜单可以保存离线资源。剧情与室内互动请在 Windows 版体验。

**下载电脑版时请选择 [ReturnToNo1-Setup.exe](https://github.com/2023011182/ReturnToNo1/releases/latest/download/ReturnToNo1-Setup.exe)。** 无需登录 GitHub。仓库里的 Code 和版本页底部的 Source code 压缩包包含发布页和网页试玩文件。

## 校园掠影

| [![教室](images/classroom-sm.webp)](https://2023011182.github.io/ReturnToNo1/images/classroom.webp) | [![二鉴塘](images/lotus-sm.webp)](https://2023011182.github.io/ReturnToNo1/images/lotus.webp) | [![校园骑行](images/bike-sm.webp)](https://2023011182.github.io/ReturnToNo1/images/bike.webp) |
| :---: | :---: | :---: |
| 教室 | 二鉴塘 | 校园骑行 |

[浏览实机相册](https://2023011182.github.io/ReturnToNo1/#gallery)　·　[拖动对比体育馆看台收起和展开的效果](https://2023011182.github.io/ReturnToNo1/#guide)

## 开始游玩

| 操作 | 按键 |
| --- | --- |
| 移动、转向 | WASD、鼠标 |
| 奔跑、跳跃、下蹲 | Shift、空格、C |
| 互动、切换视角 | E、V |
| 地图、校园日历 | M、Y |
| 快速保存、读取 | F5、F9 |
| 骑行、前往餐厅、前往二鉴塘 | F4、F6、F7 |

## 安装与维护

- **首次安装**　双击安装包，从 Windows 开始菜单打开「重返一中」。
- **覆盖更新**　按 F5 保存并退出游戏。用原来的 Windows 账户运行[最新版安装包](https://github.com/2023011182/ReturnToNo1/releases/latest/download/ReturnToNo1-Setup.exe)，安装程序会沿用上次的目录。每次更新需下载完整安装包，无需先卸载。
- **旧解压版**　首次使用安装包时建议保留默认位置，确认存档和照片后再处理旧版目录。
- **卸载**　从 Windows 设置的「应用」列表卸载，或在开始菜单搜索「卸载重返一中」。个人存档与相册会保留。

<details>
<summary>备份存档和相册</summary>

退出游戏，把这一行粘贴到文件资源管理器的地址栏，复制整个文件夹。

```text
%USERPROFILE%\AppData\LocalLow\Zhuyuan Studio\重返一中
```

照片保存在游戏安装目录上一级的 `Photos` 中。更换电脑或从旧解压版迁移时，请单独备份或复制，重名照片分别保留。

</details>

<details>
<summary>核对安装包</summary>

个人发布的安装包未做商业代码签名。打开[版本说明](https://github.com/2023011182/ReturnToNo1/releases/latest)，在安装包所在目录运行以下 PowerShell 命令，将结果与发布页上的 SHA-256 逐字核对。若不相符，请勿运行。

```powershell
Get-FileHash -Algorithm SHA256 .\ReturnToNo1-Setup.exe
```

</details>

[安装帮助](https://2023011182.github.io/ReturnToNo1/#help)　·　[历史版本](https://github.com/2023011182/ReturnToNo1/releases)　·　[反馈问题](https://github.com/2023011182/ReturnToNo1/issues)　·　[字体许可](font-license.txt)

个人制作的非官方校园探索游戏。场景、人物和活动含艺术加工，素材说明随游戏提供。
