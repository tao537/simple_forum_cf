# 自动化模板（仅模板，未安装未启用）

> 本目录只存放「模板文件」，供老周返校后或需要时人工决定是否启用。
> 建立本目录**不等于**已配置自动登录、不休眠、定时任务或巡检服务。
> 安装/启用 systemd 服务与定时器、修改休眠设置、配置自动登录，全部需要老周本人明确同意后手动操作。

## 文件清单

- `kuhai-auto-check.service` — systemd user service 模板：执行一次只读巡检脚本。
- `kuhai-auto-check.timer` — systemd user timer 模板：每天定时触发上面的 service（示例为每天 10:00 与 20:00）。
- `dsh-task-template.md` — DSH 指派 WorkBody 的任务卡模板（调度方填写）。
- `workbody-report-template.md` — WorkBody 回报结果模板（执行方填写）。

## 安装提示（仅说明，不执行）

如需启用，老周本人可执行（注意路径按实际仓库位置调整）：

```
systemctl --user enable --now kuhai-auto-check.timer
```

脚本本身严格只读：不 push、不 deploy、不碰密钥/数据。规则见 `docs/unattended-rules.md`。
