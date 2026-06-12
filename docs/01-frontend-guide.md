# 三国砍王 - 前端开发指南

## 项目信息

- **引擎**：Cocos Creator 3.x
- **语言**：TypeScript
- **平台**：微信小游戏
- **项目路径**：`/opt/1panel/apps/go/NewProject`

---

## 登录流程

### 设备ID获取

```typescript
// 获取或生成设备ID
function getDeviceId(): string {
  let deviceId = wx.getStorageSync('deviceId');
  if (!deviceId) {
    deviceId = generateUUID();
    wx.setStorageSync('deviceId', deviceId);
  }
  return deviceId;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
```

### 登录请求

```typescript
async function login(): Promise<UserInfo> {
  const deviceId = getDeviceId();
  const res = await wx.request({
    url: 'http://服务器IP:8081/api/auth/login',
    method: 'POST',
    header: { 'X-Device-Id': deviceId },
    data: { deviceId }
  });
  return res.data.data;
}
```

---

## 核心场景

### 1. 战斗场景（主场景）

**UI 元素**：
- 章节名称（顶部）
- 敌人名称 + 血条
- 玩家信息（战力、DPS、称号）
- 冲锋按钮（点击攻击）
- 底部导航（图鉴、称号、排行榜）

**核心逻辑**：

```typescript
class BattleController {
  private enemyHp: number = 0;
  private enemyMaxHp: number = 0;
  private dps: number = 0;
  private power: number = 0;
  private dpsTimer: number = 0;

  // 每秒自动攻击
  update(dt: number) {
    this.dpsTimer += dt;
    if (this.dpsTimer >= 1) {
      this.dpsTimer -= 1;
      this.dealDamage(this.dps);
    }
  }

  // 点击攻击
  onAttackClick() {
    const clickDamage = this.power;
    this.dealDamage(clickDamage);
  }

  // 造成伤害
  async dealDamage(damage: number) {
    this.enemyHp -= damage;
    if (this.enemyHp <= 0) {
      await this.onEnemyKilled();
    }
    this.updateUI();
  }

  // 敌人死亡
  async onEnemyKilled() {
    // 播放死亡动画
    // 显示奖励
    // 请求下一关敌人
    const nextEnemy = await this.fetchNextEnemy();
    this.enemyHp = nextEnemy.enemyMaxHp;
    this.enemyMaxHp = nextEnemy.enemyMaxHp;
    this.updateUI();
  }
}
```

---

### 2. 图鉴场景

**UI 元素**：
- 图鉴列表（滚动）
- 已解锁：显示名称 + 描述 + 解锁时间
- 未解锁：显示"???" + 灰色

```typescript
class IllustrationController {
  async loadIllustrations() {
    const res = await wx.request({
      url: 'http://服务器IP:8081/api/illustration/list',
      method: 'GET',
      header: { 'X-Device-Id': getDeviceId() }
    });
    return res.data.data;
  }
}
```

---

### 3. 称号场景

**UI 元素**：
- 当前称号（高亮显示）
- 称号列表（进度条显示）

---

### 4. 排行榜场景

**UI 元素**：
- 排行榜列表
- 我的排名（底部固定）
- 分页加载

---

## 网络请求封装

```typescript
// utils/request.ts
const BASE_URL = 'http://服务器IP:8081';

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

async function request<T>(url: string, options?: any): Promise<T> {
  const deviceId = getDeviceId();
  const res = await wx.request({
    url: BASE_URL + url,
    method: options?.method || 'GET',
    header: {
      'X-Device-Id': deviceId,
      'Content-Type': 'application/json'
    },
    data: options?.data
  });

  const result = res.data as ApiResponse<T>;
  if (result.code !== 0) {
    wx.showToast({ title: result.message, icon: 'none' });
    throw new Error(result.message);
  }
  return result.data;
}

// 使用示例
const userInfo = await request<UserInfo>('/api/user/info');
```

---

## 离线收益处理

玩家上线时自动计算：

```typescript
async function handleOfflineRewards() {
  const res = await request<OfflineRewards>('/api/battle/offline', {
    method: 'POST'
  });

  if (res.offlineSeconds > 60) {
    // 显示离线收益弹窗
    showOfflineRewardPopup(res);
  }
}
```

---

## UI 规范

### 颜色方案

| 用途 | 颜色 |
|------|------|
| 主色调 | #8B4513（棕色，三国风） |
| 血条 | #E74C3C（红色） |
| 按钮 | #F39C12（橙色） |
| 文字 | #2C3E50（深灰） |
| 背景 | #F5F5DC（米色） |

### 字体

- 标题：系统默认粗体
- 正文：系统默认
- 数字：等宽字体（伤害数字）

---

## 注意事项

1. **微信域名配置**：后端域名需要配置到微信后台
2. **HTTPS**：正式发布需要 HTTPS，开发阶段可用 HTTP
3. **包体大小**：微信小游戏限制 4MB（主包）+ 20MB（分包）
4. **性能**：避免频繁网络请求，使用本地缓存
5. **兼容性**：测试不同分辨率设备
