import { Vector2D } from './Vector2D';

export class Carrot {
    position: Vector2D;
    size: number;
    hasInsect: boolean;
    isRotten: boolean;
    isEaten: boolean;
    color: string;
    insectColor: string;
    rottenColor: string;
    insectOffset: Vector2D;
    insectJumpTarget: Vector2D | null;
    insectJumpSpeed: number;
    insectAnimationTime: number;
    insectStayTime: number;
    insectMaxStayTime: number;
    activeTheme: 'kawaii' | 'christmas' | 'princess' | 'summer' | 'spring' | 'autumn' | 'valentine' | 'halloween' | 'birthday' | 'kidsday' | 'mothersday';

    constructor(x: number, y: number, hasInsect: boolean = false, isRotten: boolean = false) {
        this.position = new Vector2D(x, y);
        this.size = 45; // Made bigger from 30 to 45
        this.hasInsect = hasInsect;
        this.isRotten = isRotten;
        this.isEaten = false;
        this.color = isRotten ? '#654321' : '#ff8c00'; // Brown if rotten, orange if fresh
        this.insectColor = '#8b0000'; // Dark red for insect
        this.rottenColor = '#654321'; // Brown color for rotten carrot
        this.insectOffset = new Vector2D(0, 0);
        this.insectJumpTarget = null;
        this.insectJumpSpeed = 150; // pixels per second (slightly faster)
        this.insectAnimationTime = Math.random() * 10; // Random start time
        this.insectStayTime = 0; // How long insect has been on this carrot
        this.insectMaxStayTime = 3; // Stay for 3 seconds
        this.activeTheme = 'kawaii';
    }

    render(ctx: CanvasRenderingContext2D, theme: 'kawaii' | 'christmas' | 'princess' | 'summer' | 'spring' | 'autumn' | 'valentine' | 'halloween' | 'birthday' | 'kidsday' | 'mothersday' = 'kawaii'): void {
        if (this.isEaten) return;
        this.activeTheme = theme;

        if (theme === 'halloween') {
            this.renderPumpkin(ctx);
            return;
        }

        if (theme === 'birthday') {
            this.renderBirthdayCake(ctx);
            return;
        }

        if (theme === 'kidsday') {
            this.renderCookie(ctx);
            return;
        }

        if (theme === 'mothersday') {
            this.renderHeartMomCake(ctx);
            return;
        }
        
        // Draw anime-style carrot shadow (bigger)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(this.position.x, this.position.y + 15, 12, 4, 0, 0, 2 * Math.PI);
        ctx.fill();
        
        // Draw orange carrot body for fresh carrots (partially buried) - BIGGER!
        if (!this.isRotten && !this.hasInsect) {
            // Orange carrot gradient (scaled up)
            const carrotGradient = ctx.createLinearGradient(
                this.position.x - 12, this.position.y - 8,
                this.position.x + 12, this.position.y + 8
            );
            carrotGradient.addColorStop(0, '#FF8C00'); // Dark orange
            carrotGradient.addColorStop(0.3, '#FFA500'); // Orange
            carrotGradient.addColorStop(0.7, '#FFB347'); // Light orange
            carrotGradient.addColorStop(1, '#FFCCCB'); // Very light orange
            
            ctx.fillStyle = carrotGradient;
            ctx.beginPath();
            // Draw bigger carrot body as triangle poking out
            ctx.moveTo(this.position.x, this.position.y - 5);
            ctx.lineTo(this.position.x - 10, this.position.y + 4);
            ctx.lineTo(this.position.x + 10, this.position.y + 4);
            ctx.closePath();
            ctx.fill();
            
            // Add bigger carrot texture lines
            ctx.strokeStyle = 'rgba(255, 140, 0, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.position.x - 5, this.position.y - 2);
            ctx.lineTo(this.position.x - 3, this.position.y + 2);
            ctx.moveTo(this.position.x + 5, this.position.y - 2);
            ctx.lineTo(this.position.x + 3, this.position.y + 2);
            ctx.moveTo(this.position.x - 1, this.position.y - 3);
            ctx.lineTo(this.position.x, this.position.y + 1);
            ctx.stroke();
            
            // Add bigger cute carrot highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.moveTo(this.position.x - 2, this.position.y - 3);
            ctx.lineTo(this.position.x - 5, this.position.y + 1);
            ctx.lineTo(this.position.x - 3, this.position.y + 2);
            ctx.closePath();
            ctx.fill();
            
            // Add bigger kawaii carrot face
            // Bigger eyes
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(this.position.x - 3, this.position.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 3, this.position.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.fill();
            
            // Bigger eye sparkles
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.position.x - 3.5, this.position.y - 1.5, 0.5, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 2.5, this.position.y - 1.5, 0.5, 0, 2 * Math.PI);
            ctx.fill();
            
            // Bigger cute smile
            ctx.strokeStyle = '#FF4500';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y + 1, 2.5, 0, Math.PI);
            ctx.stroke();
            
            // Bigger kawaii blush
            ctx.fillStyle = 'rgba(255, 182, 193, 0.6)';
            ctx.beginPath();
            ctx.ellipse(this.position.x - 6, this.position.y + 1, 1.5, 1.2, 0, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + 6, this.position.y + 1, 1.5, 1.2, 0, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        // Draw bigger anime-style carrot top with gradient leaves
        const leafColor = this.isRotten ? '#8B4513' : '#32CD32';
        const leafGradient = ctx.createLinearGradient(
            this.position.x, this.position.y - 22,
            this.position.x, this.position.y
        );
        leafGradient.addColorStop(0, this.isRotten ? '#A0522D' : '#7FFF00');
        leafGradient.addColorStop(1, leafColor);
        
        ctx.fillStyle = leafGradient;
        ctx.beginPath();
        
        // Bigger kawaii-style leaves (more rounded and cute)
        ctx.ellipse(this.position.x - 9, this.position.y - 12, 4.5, 12, -0.3, 0, 2 * Math.PI);
        ctx.ellipse(this.position.x - 3, this.position.y - 15, 3.5, 13, -0.1, 0, 2 * Math.PI);
        ctx.ellipse(this.position.x + 3, this.position.y - 15, 3.5, 13, 0.1, 0, 2 * Math.PI);
        ctx.ellipse(this.position.x + 9, this.position.y - 12, 4.5, 12, 0.3, 0, 2 * Math.PI);
        ctx.fill();
        
        // Add bigger leaf highlights for anime effect
        ctx.fillStyle = this.isRotten ? 'rgba(205, 133, 63, 0.6)' : 'rgba(144, 238, 144, 0.6)';
        ctx.beginPath();
        ctx.ellipse(this.position.x - 9, this.position.y - 15, 1.5, 4.5, -0.3, 0, 2 * Math.PI);
        ctx.ellipse(this.position.x + 3, this.position.y - 18, 1.5, 4.5, 0.1, 0, 2 * Math.PI);
        ctx.fill();
        
        // Show bigger kawaii insect if present (with dynamic position)
        if (this.hasInsect) {
            this.renderInsect(ctx, this.getInsectPosition());
        }
        
        // Show kawaii rotten effects
        if (this.isRotten) {
            // Draw brown rotten carrot body
            const rottenGradient = ctx.createLinearGradient(
                this.position.x - 8, this.position.y - 5,
                this.position.x + 8, this.position.y + 5
            );
            rottenGradient.addColorStop(0, '#8B4513'); // Saddle brown
            rottenGradient.addColorStop(0.5, '#A0522D'); // Sienna
            rottenGradient.addColorStop(1, '#CD853F'); // Peru
            
            ctx.fillStyle = rottenGradient;
            ctx.beginPath();
            // Draw rotten carrot body
            ctx.moveTo(this.position.x, this.position.y - 3);
            ctx.lineTo(this.position.x - 6, this.position.y + 2);
            ctx.lineTo(this.position.x + 6, this.position.y + 2);
            ctx.closePath();
            ctx.fill();
            
            // Add sad kawaii face to rotten carrot
            // X eyes (knocked out)
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(this.position.x - 2.5, this.position.y - 1.5);
            ctx.lineTo(this.position.x - 1.5, this.position.y - 0.5);
            ctx.moveTo(this.position.x - 1.5, this.position.y - 1.5);
            ctx.lineTo(this.position.x - 2.5, this.position.y - 0.5);
            ctx.moveTo(this.position.x + 1.5, this.position.y - 1.5);
            ctx.lineTo(this.position.x + 2.5, this.position.y - 0.5);
            ctx.moveTo(this.position.x + 2.5, this.position.y - 1.5);
            ctx.lineTo(this.position.x + 1.5, this.position.y - 0.5);
            ctx.stroke();
            
            // Sad mouth
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y + 1, 1.5, Math.PI, 0);
            ctx.stroke();
            
            // Rotten spots with gradient
            const rotGradient = ctx.createRadialGradient(
                this.position.x - 3, this.position.y - 5, 0,
                this.position.x - 3, this.position.y - 5, 3
            );
            rotGradient.addColorStop(0, '#4a2c17');
            rotGradient.addColorStop(1, '#2F1B14');
            ctx.fillStyle = rotGradient;
            ctx.beginPath();
            ctx.arc(this.position.x - 3, this.position.y - 5, 2, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 4, this.position.y - 7, 1.5, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 1, this.position.y, 1, 0, 2 * Math.PI);
            ctx.fill();
            
            // Anime-style stink lines
            ctx.strokeStyle = 'rgba(139, 69, 19, 0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                const offsetX = (i - 1) * 3;
                ctx.moveTo(this.position.x + offsetX, this.position.y - 15);
                ctx.bezierCurveTo(
                    this.position.x + offsetX - 2, this.position.y - 18,
                    this.position.x + offsetX + 2, this.position.y - 20,
                    this.position.x + offsetX, this.position.y - 22
                );
            }
            ctx.stroke();
        }

        // Draw insect if present
        if (this.hasInsect) {
            ctx.fillStyle = this.insectColor;
            ctx.beginPath();
            ctx.arc(this.position.x + 8, this.position.y - 5, 6, 0, 2 * Math.PI);
            ctx.fill();

            // Insect antennae
            ctx.strokeStyle = this.insectColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.position.x + 8, this.position.y - 11);
            ctx.lineTo(this.position.x + 5, this.position.y - 15);
            ctx.moveTo(this.position.x + 8, this.position.y - 11);
            ctx.lineTo(this.position.x + 11, this.position.y - 15);
            ctx.stroke();
        }

        // Draw outline
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.size / 2 + 5, 0, 2 * Math.PI);
        ctx.stroke();
    }

    private renderBirthdayCake(ctx: CanvasRenderingContext2D): void {
        const x = this.position.x;
        const y = this.position.y;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(x, y + 18, 16, 5, 0, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#ECEFF1';
        ctx.beginPath();
        ctx.ellipse(x, y + 14, 20, 5, 0, 0, 2 * Math.PI);
        ctx.fill();

        const layerColors = this.isRotten
            ? ['#8D6E63', '#A1887F', '#BCAAA4']
            : ['#FF69B4', '#FFD700', '#87CEFA'];
        const layerWidths = [22, 18, 14];
        const layerHeights = [10, 9, 8];
        let layerY = y + 10;

        for (let i = 0; i < 3; i++) {
            const w = layerWidths[i];
            const h = layerHeights[i];
            layerY -= h;
            const layerGradient = ctx.createLinearGradient(x - w, layerY, x + w, layerY + h);
            layerGradient.addColorStop(0, layerColors[i]);
            layerGradient.addColorStop(1, this.isRotten ? '#6D4C41' : layerColors[i]);
            ctx.fillStyle = layerGradient;
            ctx.fillRect(x - w, layerY, w * 2, h);

            if (!this.isRotten) {
                ctx.fillStyle = '#FFFFFF';
                for (let drip = -1; drip <= 1; drip++) {
                    ctx.beginPath();
                    ctx.arc(x + drip * 7, layerY + h, 2.5, 0, Math.PI);
                    ctx.fill();
                }
            }
        }

        if (!this.isRotten && !this.hasInsect) {
            const candleColors = ['#FF5252', '#448AFF', '#FFEB3B'];
            for (let c = -1; c <= 1; c++) {
                ctx.fillStyle = candleColors[c + 1];
                ctx.fillRect(x + c * 7 - 1.5, layerY - 10, 3, 10);
                ctx.fillStyle = '#FF9800';
                ctx.beginPath();
                ctx.ellipse(x + c * 7, layerY - 12, 2, 3.5, 0, 0, 2 * Math.PI);
                ctx.fill();
                ctx.fillStyle = '#FFEB3B';
                ctx.beginPath();
                ctx.arc(x + c * 7, layerY - 14, 1.5, 0, 2 * Math.PI);
                ctx.fill();
            }

            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(x - 4, layerY + 4, 1.2, 0, 2 * Math.PI);
            ctx.arc(x + 4, layerY + 4, 1.2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#FF1493';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, layerY + 7, 3, 0, Math.PI);
            ctx.stroke();
        }

        if (this.isRotten) {
            ctx.strokeStyle = '#3E2723';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - 4, layerY + 2);
            ctx.lineTo(x - 2, layerY + 5);
            ctx.moveTo(x - 2, layerY + 2);
            ctx.lineTo(x - 4, layerY + 5);
            ctx.moveTo(x + 2, layerY + 2);
            ctx.lineTo(x + 4, layerY + 5);
            ctx.moveTo(x + 4, layerY + 2);
            ctx.lineTo(x + 2, layerY + 5);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, layerY + 8, 2.5, Math.PI, 0);
            ctx.stroke();
        }

        if (this.hasInsect) {
            const insectPos = this.getInsectPosition();
            if (this.insectJumpTarget) {
                ctx.strokeStyle = 'rgba(255, 99, 71, 0.3)';
                ctx.lineWidth = 2;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(insectPos.x, insectPos.y);
                ctx.lineTo(this.insectJumpTarget.x + 4, this.insectJumpTarget.y - 12);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            const bugGradient = ctx.createRadialGradient(
                insectPos.x - 1, insectPos.y + 1, 0,
                insectPos.x, insectPos.y, 7
            );
            bugGradient.addColorStop(0, '#FF6347');
            bugGradient.addColorStop(1, '#8B0000');
            ctx.fillStyle = bugGradient;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, 6, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.fill();
        }

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.size / 2 + 5, 0, 2 * Math.PI);
        ctx.stroke();
    }

    private fillHeartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
        ctx.beginPath();
        ctx.moveTo(x, y + size * 0.25);
        ctx.bezierCurveTo(x, y - size * 0.05, x - size * 0.5, y - size * 0.05, x - size * 0.5, y + size * 0.2);
        ctx.bezierCurveTo(x - size * 0.5, y + size * 0.45, x, y + size * 0.62, x, y + size * 0.75);
        ctx.bezierCurveTo(x, y + size * 0.62, x + size * 0.5, y + size * 0.45, x + size * 0.5, y + size * 0.2);
        ctx.bezierCurveTo(x + size * 0.5, y - size * 0.05, x, y - size * 0.05, x, y + size * 0.25);
        ctx.closePath();
    }

    private renderHeartMomCake(ctx: CanvasRenderingContext2D): void {
        const x = this.position.x;
        const y = this.position.y;
        const heartSize = 34;
        const heartTop = y - heartSize * 0.35;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(x, y + 16, 15, 4, 0, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#FCE4EC';
        ctx.beginPath();
        ctx.ellipse(x, y + 12, 18, 5, 0, 0, 2 * Math.PI);
        ctx.fill();

        const heartGradient = ctx.createLinearGradient(x, heartTop, x, heartTop + heartSize);
        if (this.isRotten) {
            heartGradient.addColorStop(0, '#A1887F');
            heartGradient.addColorStop(1, '#6D4C41');
        } else {
            heartGradient.addColorStop(0, '#FFB6C1');
            heartGradient.addColorStop(0.5, '#F48FB1');
            heartGradient.addColorStop(1, '#EC407A');
        }
        ctx.fillStyle = heartGradient;
        this.fillHeartPath(ctx, x, heartTop, heartSize);
        ctx.fill();

        ctx.strokeStyle = this.isRotten ? '#5D4037' : '#FFFFFF';
        ctx.lineWidth = 2.5;
        this.fillHeartPath(ctx, x, heartTop, heartSize);
        ctx.stroke();

        if (!this.isRotten && !this.hasInsect) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.beginPath();
            ctx.ellipse(x - 6, heartTop + 8, 5, 7, -0.3, 0, 2 * Math.PI);
            ctx.fill();
        }

        ctx.fillStyle = this.isRotten ? '#3E2723' : (this.hasInsect ? '#AD1457' : '#C2185B');
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('MOM', x, heartTop + heartSize * 0.38);

        if (!this.isRotten && !this.hasInsect) {
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(x - 5, heartTop + heartSize * 0.52, 1.2, 0, 2 * Math.PI);
            ctx.arc(x + 5, heartTop + heartSize * 0.52, 1.2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#AD1457';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, heartTop + heartSize * 0.58, 3, 0, Math.PI);
            ctx.stroke();
        }

        if (this.isRotten) {
            ctx.strokeStyle = '#3E2723';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - 4, heartTop + heartSize * 0.48);
            ctx.lineTo(x - 1, heartTop + heartSize * 0.52);
            ctx.moveTo(x - 1, heartTop + heartSize * 0.48);
            ctx.lineTo(x - 4, heartTop + heartSize * 0.52);
            ctx.moveTo(x + 1, heartTop + heartSize * 0.48);
            ctx.lineTo(x + 4, heartTop + heartSize * 0.52);
            ctx.moveTo(x + 4, heartTop + heartSize * 0.48);
            ctx.lineTo(x + 1, heartTop + heartSize * 0.52);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, heartTop + heartSize * 0.62, 2.5, Math.PI, 0);
            ctx.stroke();
        }

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.size / 2 + 5, 0, 2 * Math.PI);
        ctx.stroke();

        if (this.hasInsect) {
            this.renderHeartBugSigns(ctx, x, y, heartTop, heartSize);
        }
    }

    private renderHeartBugSigns(ctx: CanvasRenderingContext2D, x: number, y: number, heartTop: number, heartSize: number): void {
        const insectPos = this.getInsectPosition();

        ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(x, y, this.size / 2 + 2, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(255, 215, 0, 0.95)';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 3]);
        this.fillHeartPath(ctx, x, heartTop, heartSize);
        ctx.stroke();
        ctx.setLineDash([]);

        const badgeX = x + heartSize * 0.36;
        const badgeY = heartTop + 4;
        ctx.fillStyle = '#FF5252';
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', badgeX, badgeY + 0.5);

        this.renderInsect(ctx, insectPos, true, 1.3);
    }

    private renderInsect(ctx: CanvasRenderingContext2D, insectPos: Vector2D, showIdleHalo = false, scale = 1): void {
        if (this.insectJumpTarget) {
            ctx.strokeStyle = 'rgba(255, 99, 71, 0.3)';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(insectPos.x, insectPos.y);
            const targetAnchor = this.getInsectAnchorAt(this.insectJumpTarget, this.activeTheme);
            ctx.lineTo(targetAnchor.x, targetAnchor.y);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        if (showIdleHalo && !this.insectJumpTarget && this.insectStayTime < this.insectMaxStayTime - 1.5) {
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, 14 * scale, 0, 2 * Math.PI);
            ctx.stroke();
        }

        ctx.save();
        ctx.translate(insectPos.x, insectPos.y);
        ctx.scale(scale, scale);

        const bugGradient = ctx.createRadialGradient(-1, 1, 0, 0, 0, 7);
        bugGradient.addColorStop(0, '#FF6347');
        bugGradient.addColorStop(1, '#8B0000');
        ctx.fillStyle = bugGradient;
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-3, -1, 2.2, 0, 2 * Math.PI);
        ctx.arc(3, -1, 2.2, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(-3, -1, 1.2, 0, 2 * Math.PI);
        ctx.arc(3, -1, 1.2, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-3.8, -1.8, 0.5, 0, 2 * Math.PI);
        ctx.arc(2.2, -1.8, 0.5, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = '#8B0000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-3, -5);
        ctx.lineTo(-6, -9);
        ctx.moveTo(3, -5);
        ctx.lineTo(6, -9);
        ctx.stroke();

        ctx.fillStyle = '#FF6347';
        ctx.beginPath();
        ctx.arc(-6, -9, 1.5, 0, 2 * Math.PI);
        ctx.arc(6, -9, 1.5, 0, 2 * Math.PI);
        ctx.fill();

        ctx.restore();

        if (this.insectJumpTarget) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const offset = i * 8;
                ctx.beginPath();
                ctx.moveTo(insectPos.x - offset - 10, insectPos.y + 2);
                ctx.lineTo(insectPos.x - offset - 15, insectPos.y + 4);
                ctx.stroke();
            }
        } else if (this.insectStayTime >= this.insectMaxStayTime - 1.5) {
            const readiness = (this.insectStayTime - (this.insectMaxStayTime - 1.5)) / 1.5;
            const glowIntensity = 0.3 + (readiness * 0.7);
            const pulseSize = (8 + Math.sin(this.insectAnimationTime * 8) * 3) * scale;
            ctx.fillStyle = `rgba(255, 255, 0, ${glowIntensity * 0.3})`;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, pulseSize, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 255, 0, ${glowIntensity})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, 12 * scale, -Math.PI / 2, -Math.PI / 2 + (readiness * 2 * Math.PI));
            ctx.stroke();
        }
    }

    private renderCookie(ctx: CanvasRenderingContext2D): void {
        const x = this.position.x;
        const y = this.position.y;
        const radius = 16;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(x, y + 14, 14, 4, 0, 0, 2 * Math.PI);
        ctx.fill();

        const cookieGradient = ctx.createRadialGradient(x - 4, y - 4, 0, x, y, radius);
        if (this.isRotten) {
            cookieGradient.addColorStop(0, '#A1887F');
            cookieGradient.addColorStop(1, '#6D4C41');
        } else {
            cookieGradient.addColorStop(0, '#FFE0B2');
            cookieGradient.addColorStop(0.5, '#FFCC80');
            cookieGradient.addColorStop(1, '#D7A86E');
        }
        ctx.fillStyle = cookieGradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = this.isRotten ? '#5D4037' : '#C68C53';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.stroke();

        const chipPositions = [
            { dx: -7, dy: -5 }, { dx: 5, dy: -7 }, { dx: -3, dy: 6 },
            { dx: 8, dy: 3 }, { dx: -9, dy: 4 }, { dx: 2, dy: -2 }
        ];
        for (const chip of chipPositions) {
            ctx.fillStyle = this.isRotten ? '#4E342E' : '#5D4037';
            ctx.beginPath();
            ctx.arc(x + chip.dx, y + chip.dy, 2.5, 0, 2 * Math.PI);
            ctx.fill();
        }

        if (!this.isRotten && !this.hasInsect) {
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(x - 5, y - 2, 1.5, 0, 2 * Math.PI);
            ctx.arc(x + 5, y - 2, 1.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(x - 5.5, y - 2.5, 0.5, 0, 2 * Math.PI);
            ctx.arc(x + 4.5, y - 2.5, 0.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#8D6E63';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y + 4, 4, 0, Math.PI);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 182, 193, 0.5)';
            ctx.beginPath();
            ctx.ellipse(x - 9, y + 2, 2, 1.5, 0, 0, 2 * Math.PI);
            ctx.ellipse(x + 9, y + 2, 2, 1.5, 0, 0, 2 * Math.PI);
            ctx.fill();
        }

        if (this.isRotten) {
            ctx.strokeStyle = '#3E2723';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - 4, y - 1);
            ctx.lineTo(x - 2, y + 2);
            ctx.moveTo(x - 2, y - 1);
            ctx.lineTo(x - 4, y + 2);
            ctx.moveTo(x + 2, y - 1);
            ctx.lineTo(x + 4, y + 2);
            ctx.moveTo(x + 4, y - 1);
            ctx.lineTo(x + 2, y + 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y + 6, 3, Math.PI, 0);
            ctx.stroke();
        }

        if (this.hasInsect) {
            const insectPos = this.getInsectPosition();
            const bugGradient = ctx.createRadialGradient(
                insectPos.x - 1, insectPos.y + 1, 0,
                insectPos.x, insectPos.y, 7
            );
            bugGradient.addColorStop(0, '#FF6347');
            bugGradient.addColorStop(1, '#8B0000');
            ctx.fillStyle = bugGradient;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, 6, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.fill();
        }

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.size / 2 + 5, 0, 2 * Math.PI);
        ctx.stroke();
    }

    private renderPumpkin(ctx: CanvasRenderingContext2D): void {
        const x = this.position.x;
        const y = this.position.y;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(x, y + 18, 16, 5, 0, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#33691E';
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 22);
        ctx.lineTo(x + 4, y - 22);
        ctx.lineTo(x + 2, y - 32);
        ctx.lineTo(x - 2, y - 32);
        ctx.closePath();
        ctx.fill();

        const pumpkinGradient = ctx.createRadialGradient(x - 4, y - 4, 0, x, y + 2, 20);
        if (this.isRotten) {
            pumpkinGradient.addColorStop(0, '#8D6E63');
            pumpkinGradient.addColorStop(1, '#5D4037');
        } else {
            pumpkinGradient.addColorStop(0, '#FFB74D');
            pumpkinGradient.addColorStop(0.5, '#FF8F00');
            pumpkinGradient.addColorStop(1, '#E65100');
        }
        ctx.fillStyle = pumpkinGradient;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, 18, 16, 0, 0, 2 * Math.PI);
        ctx.fill();

        if (!this.isRotten) {
            ctx.strokeStyle = '#BF360C';
            ctx.lineWidth = 1.5;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(x + i * 5, y - 10);
                ctx.quadraticCurveTo(x + i * 7, y + 2, x + i * 5, y + 16);
                ctx.stroke();
            }
        }

        if (!this.hasInsect) {
            ctx.fillStyle = '#3E2723';
            if (this.isRotten) {
                ctx.strokeStyle = '#3E2723';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x - 7, y - 2);
                ctx.lineTo(x - 3, y + 2);
                ctx.moveTo(x - 3, y - 2);
                ctx.lineTo(x - 7, y + 2);
                ctx.moveTo(x + 3, y - 2);
                ctx.lineTo(x + 7, y + 2);
                ctx.moveTo(x + 7, y - 2);
                ctx.lineTo(x + 3, y + 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(x, y + 8, 4, Math.PI, 0);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(x - 8, y - 2);
                ctx.lineTo(x - 5, y + 3);
                ctx.lineTo(x - 11, y + 3);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(x + 8, y - 2);
                ctx.lineTo(x + 11, y + 3);
                ctx.lineTo(x + 5, y + 3);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(x - 8, y + 10);
                ctx.lineTo(x - 4, y + 7);
                ctx.lineTo(x, y + 12);
                ctx.lineTo(x + 4, y + 7);
                ctx.lineTo(x + 8, y + 10);
                ctx.lineTo(x + 6, y + 14);
                ctx.lineTo(x - 6, y + 14);
                ctx.closePath();
                ctx.fill();
            }
        }

        if (this.hasInsect) {
            const insectPos = this.getInsectPosition();

            if (this.insectJumpTarget) {
                ctx.strokeStyle = 'rgba(255, 99, 71, 0.3)';
                ctx.lineWidth = 2;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(insectPos.x, insectPos.y);
                ctx.lineTo(this.insectJumpTarget.x + 4, this.insectJumpTarget.y - 12);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            const bugGradient = ctx.createRadialGradient(
                insectPos.x - 1, insectPos.y + 1, 0,
                insectPos.x, insectPos.y, 7
            );
            bugGradient.addColorStop(0, '#FF6347');
            bugGradient.addColorStop(1, '#8B0000');
            ctx.fillStyle = bugGradient;
            ctx.beginPath();
            ctx.arc(insectPos.x, insectPos.y, 6, 0, 2 * Math.PI);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 2.2, 0, 2 * Math.PI);
            ctx.fill();

            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(insectPos.x - 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.arc(insectPos.x + 3, insectPos.y - 1, 1.2, 0, 2 * Math.PI);
            ctx.fill();
        }

        if (this.isRotten) {
            ctx.strokeStyle = 'rgba(62, 39, 35, 0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                const offsetX = (i - 1) * 4;
                ctx.moveTo(x + offsetX, y - 24);
                ctx.bezierCurveTo(
                    x + offsetX - 2, y - 28,
                    x + offsetX + 2, y - 30,
                    x + offsetX, y - 32
                );
            }
            ctx.stroke();
        }

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.size / 2 + 5, 0, 2 * Math.PI);
        ctx.stroke();
    }

    getBounds(): { x: number, y: number, width: number, height: number } {
        const radius = this.size / 2 + 8; // Bigger bounds for bigger carrots
        return {
            x: this.position.x - radius,
            y: this.position.y - radius,
            width: radius * 2,
            height: radius * 2
        };
    }

    distanceTo(other: Vector2D): number {
        return this.position.subtract(other).magnitude();
    }

    isSafeToJumpOn(): boolean {
        return !this.hasInsect && !this.isRotten;
    }

    updateInsect(
        deltaTime: number,
        otherCarrots: Carrot[],
        theme: 'kawaii' | 'christmas' | 'princess' | 'summer' | 'spring' | 'autumn' | 'valentine' | 'halloween' | 'birthday' | 'kidsday' | 'mothersday' = 'kawaii'
    ): void {
        this.activeTheme = theme;
        if (!this.hasInsect || this.isEaten) return;
        
        this.insectAnimationTime += deltaTime;
        this.insectStayTime += deltaTime;
        
        // If insect is jumping to another carrot
        if (this.insectJumpTarget) {
            const direction = this.insectJumpTarget.subtract(this.getInsectPosition());
            const distance = direction.magnitude();
            
            if (distance < 5) {
                // Reached target - find the target carrot and move insect there
                for (const carrot of otherCarrots) {
                    if (carrot !== this && !carrot.isEaten && 
                        carrot.position.subtract(this.insectJumpTarget).magnitude() < 20) {
                        // Transfer insect
                        this.hasInsect = false;
                        carrot.hasInsect = true;
                        carrot.insectOffset = new Vector2D(0, 0);
                        carrot.insectJumpTarget = null;
                        carrot.insectStayTime = 0; // Reset stay timer for new carrot
                        this.insectJumpTarget = null;
                        return;
                    }
                }
                // If no target carrot found, stop jumping and reset timer
                this.insectJumpTarget = null;
                this.insectOffset = new Vector2D(0, 0);
                this.insectStayTime = 0;
            } else {
                // Continue jumping
                const moveVector = direction.normalize().multiply(this.insectJumpSpeed * deltaTime);
                this.insectOffset = this.insectOffset.add(moveVector);
            }
        } else {
            // Only jump after staying for 10 seconds
            if (this.insectStayTime >= this.insectMaxStayTime) {
                const nearbyCarrots = otherCarrots.filter(carrot => 
                    carrot !== this && 
                    !carrot.isEaten && 
                    !carrot.hasInsect &&
                    carrot.distanceTo(this.position) < 250 // Slightly increased range
                );
                
                if (nearbyCarrots.length > 0) {
                    const targetCarrot = nearbyCarrots[Math.floor(Math.random() * nearbyCarrots.length)];
                    this.insectJumpTarget = targetCarrot.position.copy();
                    // Don't reset stay time here - it gets reset when insect reaches target
                }
            }
            
            // Small wiggle animation when not jumping (more active when ready to jump)
            const wiggleIntensity = this.insectStayTime >= this.insectMaxStayTime - 1 ? 3 : 1.5; // More wiggly in last 1 second
            this.insectOffset = new Vector2D(
                Math.sin(this.insectAnimationTime * 3) * wiggleIntensity,
                Math.cos(this.insectAnimationTime * 2) * (wiggleIntensity * 0.7)
            );
        }
    }
    
    getInsectPosition(): Vector2D {
        return this.getInsectAnchor().add(this.insectOffset);
    }

    private getInsectAnchor(): Vector2D {
        return this.getInsectAnchorAt(this.position, this.activeTheme);
    }

    private getInsectAnchorAt(position: Vector2D, theme: Carrot['activeTheme']): Vector2D {
        if (theme === 'mothersday') {
            const heartSize = 34;
            const heartTop = position.y - heartSize * 0.35;
            return new Vector2D(position.x, heartTop - 2);
        }
        return position.add(new Vector2D(4, -12));
    }
}
