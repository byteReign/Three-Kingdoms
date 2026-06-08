import { _decorator, Component, Node, Button, ProgressBar, Label, Sprite, Color, resources, ImageAsset, SpriteFrame, tween, Vec3, math } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Game')
export class Game extends Component {

    @property(ProgressBar)
    public hpBar: ProgressBar = null!;  // 血条

    @property(Label)
    public monsterLabel: Label = null!;  // 怪物名称标签

    @property(Button)
    public attackButton: Button = null!; // 攻击按钮

    @property(Node)
    public bossNode: Node = null!;  // Boss 节点

    private currentMonsterIndex: number = 0;  // 当前怪物索引
    private maxHP: number = 100;
    private currentHP: number = 100;
    private hpMultiplier: number = 1;  // 血量倍率
    private isShaking: boolean = false;  // 是否正在抖动
    private originalScale: Vec3 = new Vec3(1, 1, 1);  // 原始缩放
    private originalPosition: Vec3 = new Vec3(0, 0, 0);  // 原始位置

    start() {
        // 绑定按钮点击事件
        this.attackButton.node.on('click', this.onAttack, this);

        // 保存 Boss 原始缩放和位置
        this.originalScale = this.bossNode.getScale();
        this.originalPosition = this.bossNode.getPosition();

        // 初始化第一个怪物
        this.initMonster(0);
    }

    initMonster(index: number) {
        // 更新血量倍率（每换一个怪物血量翻倍）
        this.hpMultiplier = Math.pow(2, index);
        this.maxHP = 100 * this.hpMultiplier;
        this.currentHP = this.maxHP;

        // 重置 Boss 位置和缩放（从上方落下）
        this.bossNode.setPosition(this.originalPosition.x, this.originalPosition.y + 300, this.originalPosition.z);
        this.bossNode.setScale(0, 0, 0);

        // 设置颜色区分不同怪物
        const sprite = this.bossNode.getComponent(Sprite);
        if (sprite) {
            const colors = [
                new Color(255, 100, 100),   // 红色 - 怪物 1
                new Color(100, 255, 100),   // 绿色 - 怪物 2
                new Color(100, 100, 255)    // 蓝色 - 怪物 3
            ];
            sprite.color = colors[index];
        }

        // 更新标签
        if (this.monsterLabel) {
            this.monsterLabel.string = `怪物 ${index + 1} (血量：${this.maxHP})`;
        }

        this.updateHPBar();
        console.log(`第${index + 1}个怪物出现，血量：${this.maxHP}`);

        // 弹跳动画：从上方落下
        this.monsterDropAnimation();
    }

    // 怪物掉落动画
    monsterDropAnimation() {
        tween(this.bossNode)
            .to(0.5, { position: this.originalPosition, scale: this.originalScale }, { easing: 'bounceOut' })
            .start();
    }

    // 受击抖动动画
    shakeAnimation() {
        if (this.isShaking || !this.bossNode) return;
        
        this.isShaking = true;
        const originalPos = this.bossNode.position.clone();
        
        tween(this.bossNode)
            .by(0.05, { position: new Vec3(-10, 0, 0) })
            .by(0.05, { position: new Vec3(10, 0, 0) })
            .by(0.05, { position: new Vec3(-10, 0, 0) })
            .by(0.05, { position: new Vec3(10, 0, 0) })
            .to(0.05, { position: originalPos })
            .call(() => {
                this.isShaking = false;
            })
            .start();
    }

    // 死亡消失动画
    deathAnimation() {
        tween(this.bossNode)
            .to(0.3, { scale: new Vec3(0, 0, 0) })
            .start();
    }

    onAttack() {
        // 播放抖动动画
        this.shakeAnimation();

        // 每次点击造成 10 点伤害
        this.currentHP -= 10;

        if (this.currentHP <= 0) {
            this.currentHP = 0;
            console.log(`第${this.currentMonsterIndex + 1}个怪物死亡！`);

            // 播放死亡动画
            this.deathAnimation();

            // 切换到下一个怪物
            this.currentMonsterIndex++;

            if (this.currentMonsterIndex >= 3) {
                // 所有怪物都死亡了，循环回第一个
                this.currentMonsterIndex = 0;
                console.log('所有怪物已击败，重新开始循环！');
            }

            // 延迟后切换到下一个怪物（等消失动画完成）
            setTimeout(() => {
                this.initMonster(this.currentMonsterIndex);
            }, 1000);
        } else {
            this.updateHPBar();
            console.log(`怪物当前血量：${this.currentHP}/${this.maxHP}`);
        }
    }

    updateHPBar() {
        this.hpBar.progress = this.currentHP / this.maxHP;
    }
}