import { Vector2D } from './Vector2D';
import { InputHandler } from './InputHandler';
import { Carrot } from './Carrot';

export class Rabbit {
    position: Vector2D;
    targetPosition: Vector2D;
    size: number;
    isJumping: boolean;
    jumpSpeed: number;
    color: string;
    currentCarrot: Carrot | null;
    animationTime: number;
    isMoving: boolean;
    hungerTimer: number;
    maxHungerTime: number;
    moveSpeed: number;
    isDead: boolean;
    rabbitColor: 'pink' | 'blue' = 'pink'; // Rabbit color theme

    constructor(x: number, y: number) {
        this.position = new Vector2D(x, y);
        this.targetPosition = new Vector2D(x, y);
        this.size = 25;
        this.isJumping = false;
        this.jumpSpeed = 300; // pixels per second
        this.color = '#ffffff'; // White rabbit
        this.currentCarrot = null;
        this.animationTime = 0;
        this.isMoving = false;
        this.hungerTimer = 0;
        this.maxHungerTime = 5; // 5 seconds until death
        this.moveSpeed = 150; // pixels per second
        this.isDead = false;
    }
    
    setRabbitColor(color: 'pink' | 'blue'): void {
        this.rabbitColor = color;
    }

    update(deltaTime: number, inputHandler: InputHandler, canvasWidth: number, canvasHeight: number, gameWon: boolean = false): void {
        this.animationTime += deltaTime;
        
        // Update hunger timer (only if game is not won)
        if (!this.isDead && !gameWon) {
            this.hungerTimer += deltaTime;
            if (this.hungerTimer >= this.maxHungerTime) {
                this.isDead = true;
                return; // Stop updating if dead
            }
        }
        
        // Don't move if dead
        if (this.isDead) return;
        
        // Reset velocity
        const velocity = new Vector2D(0, 0);
        const speed = this.moveSpeed;

        // Handle input for movement
        this.isMoving = false;
        if (inputHandler.isUpPressed()) {
            velocity.y = -speed;
            this.isMoving = true;
        }
        if (inputHandler.isDownPressed()) {
            velocity.y = speed;
            this.isMoving = true;
        }
        if (inputHandler.isLeftPressed()) {
            velocity.x = -speed;
            this.isMoving = true;
        }
        if (inputHandler.isRightPressed()) {
            velocity.x = speed;
            this.isMoving = true;
        }

        // Normalize diagonal movement
        if (velocity.x !== 0 && velocity.y !== 0) {
            const normalized = velocity.normalize();
            velocity.x = normalized.x * speed;
            velocity.y = normalized.y * speed;
        }

        // Update position
        this.position = this.position.add(velocity.multiply(deltaTime));

        // Keep rabbit within bounds
        this.position.x = Math.max(this.size / 2, Math.min(canvasWidth - this.size / 2, this.position.x));
        this.position.y = Math.max(this.size / 2, Math.min(canvasHeight - this.size / 2, this.position.y));
    }

    tryToEat(inputHandler: InputHandler): boolean {
        // Return true if trying to eat (space key pressed)
        return !this.isDead && inputHandler.isKeyPressed('Space');
    }
    
    eatCarrot(): void {
        // Reset hunger timer when eating a carrot
        this.hungerTimer = 0;
    }
    
    getHungerPercentage(): number {
        return this.hungerTimer / this.maxHungerTime;
    }

    render(ctx: CanvasRenderingContext2D, theme: 'kawaii' | 'christmas' | 'princess' | 'summer' | 'spring' | 'autumn' | 'valentine' | 'halloween' | 'birthday' | 'kidsday' | 'mothersday' = 'kawaii'): void {
        // Check special theme modes
        const isKawaiiStyleGirl = (theme === 'kawaii' || theme === 'spring') && this.rabbitColor === 'pink';
        const isPrincess = theme === 'princess';
        const isPrincessGirl = isPrincess && this.rabbitColor === 'pink';
        const isPrincessBoy = isPrincess && this.rabbitColor === 'blue';
        const isChristmasGirl = theme === 'christmas' && this.rabbitColor === 'pink';
        const isChristmasBoy = theme === 'christmas' && this.rabbitColor === 'blue';
        const isSpringGirl = theme === 'spring' && this.rabbitColor === 'pink';
        const isSummer = theme === 'summer';
        const isAutumn = theme === 'autumn';
        
        // Add cute bouncing animation
        const bounceOffset = this.isMoving ? Math.sin(this.animationTime * 10) * 3 : Math.sin(this.animationTime * 2) * 1;
        const drawY = this.position.y + bounceOffset;
        
        // Draw anime-style shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(this.position.x, this.position.y + this.size / 2 + 5, this.size / 2, 4, 0, 0, 2 * Math.PI);
        ctx.fill();
        
        // Determine colors based on rabbit color theme
        let bodyColorLight: string;
        let bodyColorDark: string;
        if (this.rabbitColor === 'pink') {
            bodyColorLight = '#FFB6C1';
            bodyColorDark = '#FFC0CB';
        } else {
            bodyColorLight = '#B0E0E6';
            bodyColorDark = '#87CEEB';
        }
        
        // Draw fluffy tail first (on right side, behind body) - hidden when wearing dress
        const isWearingDress = isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl;
        const isWearingSuit = isPrincessBoy;
        const isWearingOutfit = isWearingDress || isWearingSuit;
        
        if (!isWearingOutfit) {
            const tailWiggle = Math.sin(this.animationTime * 8) * 2;
            const tailX = this.position.x + this.size / 2 + tailWiggle; // Position tail to the right side of body
            
            // Tail shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
            ctx.beginPath();
            ctx.arc(tailX + 1, drawY + this.size / 3 + 1, 8, 0, 2 * Math.PI);
            ctx.fill();
            
            // Main tail (fluffy) - pink or blue based on theme
            ctx.fillStyle = bodyColorLight;
            ctx.beginPath();
            ctx.arc(tailX, drawY + this.size / 3, 8, 0, 2 * Math.PI);
            ctx.fill();
            
            // Inner tail fluff
            ctx.fillStyle = bodyColorDark;
            ctx.beginPath();
            ctx.arc(tailX - 1, drawY + this.size / 3 - 1, 5, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        // Draw rabbit body (oval) with gradient - positioned below head so it's visible
        // Only draw body if not wearing a dress (dress covers the body)
        const bodyCenterY = drawY + this.size / 6; // Position body lower so it's visible below head
        
        if (!isWearingOutfit) {
        const bodyGradient = ctx.createRadialGradient(
                this.position.x - 5, bodyCenterY - 3, 0,
                this.position.x, bodyCenterY, this.size / 2
        );
            bodyGradient.addColorStop(0, bodyColorLight);
            bodyGradient.addColorStop(1, bodyColorDark);
        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
            // Draw body ellipse - long and thin (smaller horizontal radius, larger vertical radius)
            ctx.ellipse(this.position.x, bodyCenterY, this.size / 3, this.size / 2, 0, 0, 2 * Math.PI);
            ctx.fill();
            
            // Add body outline for better visibility (subtle)
            ctx.strokeStyle = bodyColorDark;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(this.position.x, bodyCenterY, this.size / 3, this.size / 2, 0, 0, 2 * Math.PI);
            ctx.stroke();
            
            // Draw rabbit belly (light pink belly on front)
            ctx.fillStyle = '#FFB6C1'; // Light pink belly
            ctx.beginPath();
            // Draw belly as a smaller ellipse on the front/center of the body
            ctx.ellipse(this.position.x + 2, bodyCenterY - 2, this.size / 4, this.size / 3, 0, 0, 2 * Math.PI);
            ctx.fill();
            
            // Add subtle belly outline
            ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
        
        // Draw dress for special themes - SVG-style for kawaii/princess, red dress for Christmas
        // Draw dress BEFORE head so head appears on top
        if ((isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) && this.rabbitColor === 'pink') {
            const cx = this.position.x;
            const dressTopY = drawY - this.size / 10;
            const dressBottomY = drawY + this.size * 0.85;
            const usePrincessShape = isPrincessGirl || isChristmasGirl;
            const topW = usePrincessShape ? this.size / 4 : this.size / 3;
            const bottomW = usePrincessShape ? this.size * 0.55 : this.size * 0.72;
            const dressMain = isChristmasGirl ? '#ff4d6d' : '#FFB6C1';
            const dressStripe = isChristmasGirl ? '#e63956' : '#FF91A4';
            const dressLace = isChristmasGirl ? '#FFFFFF' : '#FFE3F9';
            const bowMain = isChristmasGirl ? '#ff4d6d' : (isPrincessGirl ? '#FF69B4' : '#FF85A2');
            const bowCenter = isChristmasGirl ? '#c9184a' : (isPrincessGirl ? '#E0407A' : '#FF6B8A');

            ctx.fillStyle = dressMain;
            ctx.beginPath();
            ctx.moveTo(cx - topW, dressTopY);
            ctx.lineTo(cx - bottomW, dressBottomY);
            ctx.lineTo(cx + bottomW, dressBottomY);
            ctx.lineTo(cx + topW, dressTopY);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = dressStripe;
            const dressH = dressBottomY - dressTopY;
            for (let i = 0; i < 2; i++) {
                const stripeY = dressTopY + dressH * (0.35 + i * 0.25);
                const nextY = stripeY + dressH * 0.08;
                const p1 = (stripeY - dressTopY) / dressH;
                const p2 = (nextY - dressTopY) / dressH;
                const w1 = topW + (bottomW - topW) * p1;
                const w2 = topW + (bottomW - topW) * p2;
                ctx.beginPath();
                ctx.moveTo(cx - w1, stripeY);
                ctx.lineTo(cx - w2, nextY);
                ctx.lineTo(cx + w2, nextY);
                ctx.lineTo(cx + w1, stripeY);
                ctx.closePath();
                ctx.fill();
            }

            ctx.fillStyle = dressLace;
            for (let i = 0; i < 8; i++) {
                const sx = cx - bottomW + (i / 7) * (2 * bottomW);
                ctx.beginPath();
                ctx.arc(sx, dressBottomY, 2.5, Math.PI, 0);
                ctx.fill();
            }

            const bowY = dressTopY + dressH * 0.55;
            ctx.fillStyle = bowMain;
            ctx.beginPath();
            ctx.ellipse(cx - 5, bowY, 4, 3, -0.2, 0, 2 * Math.PI);
            ctx.ellipse(cx + 5, bowY, 4, 3, 0.2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = bowCenter;
            ctx.beginPath();
            ctx.arc(cx, bowY, 2.5, 0, 2 * Math.PI);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(cx, dressTopY + 2, usePrincessShape ? this.size / 5 : this.size / 4, 0, Math.PI, false);
            ctx.fill();

            if (isPrincessGirl) {
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(cx, dressTopY + 4, 2, 0, 2 * Math.PI);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(cx, bowY, 1.5, 0, 2 * Math.PI);
                ctx.fill();
            }
        } else if (isPrincessBoy) {
            this.drawPrincessSuit(ctx, drawY);
        }
        
        // Draw rabbit head (bigger for anime style)
        const headRadius = this.size / 1.8; // Bigger head
        const headGradient = ctx.createRadialGradient(
            this.position.x - 4, drawY - this.size / 3 - 3, 0,
            this.position.x, drawY - this.size / 3, headRadius
        );
        headGradient.addColorStop(0, bodyColorLight);
        headGradient.addColorStop(1, bodyColorDark);
        ctx.fillStyle = headGradient;
        ctx.beginPath();
        ctx.arc(this.position.x, drawY - this.size / 3, headRadius, 0, 2 * Math.PI);
        ctx.fill();

        if (isPrincessBoy) {
            this.drawPrincessBowTie(ctx, drawY);
        }

        // Draw anime-style ears (colored based on theme)
        const earBounce = bounceOffset * 1.2;
        const earWidth = isSummer ? 5 : 7;
        const earHeight = isSummer ? 13 : 18;
        const earSpread = isSummer ? 10 : 12;
        
        if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
            // Pink ears with soft pink inner
            ctx.fillStyle = bodyColorLight;
            ctx.beginPath();
            ctx.ellipse(this.position.x - earSpread, drawY - this.size / 1.2 + earBounce, earWidth, earHeight, -0.3, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + earSpread, drawY - this.size / 1.2 + earBounce, earWidth, earHeight, 0.3, 0, 2 * Math.PI);
            ctx.fill();
            
            // Soft pink inner ears (not for princess boys)
            if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
                ctx.fillStyle = '#FFB6C1';
                ctx.beginPath();
                ctx.ellipse(this.position.x - earSpread, drawY - this.size / 1.2 + earBounce, earWidth * 0.5, earHeight * 0.6, -0.3, 0, 2 * Math.PI);
                ctx.ellipse(this.position.x + earSpread, drawY - this.size / 1.2 + earBounce, earWidth * 0.5, earHeight * 0.6, 0.3, 0, 2 * Math.PI);
                ctx.fill();
            }
        } else {
            // Regular ears for other themes
            
            // Outer ear (colored body color)
            ctx.fillStyle = bodyColorLight;
            ctx.beginPath();
            ctx.ellipse(this.position.x - earSpread, drawY - this.size / 1.2 + earBounce, earWidth, earHeight, -0.3, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + earSpread, drawY - this.size / 1.2 + earBounce, earWidth, earHeight, 0.3, 0, 2 * Math.PI);
            ctx.fill();
            
            // Inner ear
            const innerEarColor = this.rabbitColor === 'pink' ? '#FF69B4' : '#4169E1';
            ctx.fillStyle = innerEarColor;
            ctx.beginPath();
            ctx.ellipse(this.position.x - earSpread, drawY - this.size / 1.2 + earBounce, earWidth * 0.5, earHeight * 0.6, -0.3, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + earSpread, drawY - this.size / 1.2 + earBounce, earWidth * 0.5, earHeight * 0.6, 0.3, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        // Draw pink flowers on top of head between ears for spring/princess girl mode
        if (isSpringGirl || isPrincessGirl) {
            const flowerX = this.position.x;
            const flowerY = drawY - this.size / 0.9 + earBounce * 0.5;
            
            // Green leaves behind flowers
            ctx.fillStyle = '#6B8E23';
            ctx.beginPath();
            ctx.ellipse(flowerX - 5, flowerY + 3, 2, 5, 0.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(flowerX + 5, flowerY + 3, 2, 5, -0.5, 0, 2 * Math.PI);
            ctx.fill();
            
            // Main pink flower
            ctx.fillStyle = '#FFB6C1';
            for (let i = 0; i < 5; i++) {
                const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
                const petalX = flowerX + Math.cos(angle) * 3;
                const petalY = flowerY + Math.sin(angle) * 3;
                ctx.beginPath();
                ctx.arc(petalX, petalY, 2.5, 0, 2 * Math.PI);
                ctx.fill();
            }
            ctx.fillStyle = '#FF69B4';
            ctx.beginPath();
            ctx.arc(flowerX, flowerY, 2, 0, 2 * Math.PI);
            ctx.fill();
            
            // Second smaller flower (left)
            ctx.fillStyle = '#FFC0CB';
            for (let i = 0; i < 5; i++) {
                const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
                const petalX = flowerX - 7 + Math.cos(angle) * 2;
                const petalY = flowerY + 2 + Math.sin(angle) * 2;
                ctx.beginPath();
                ctx.arc(petalX, petalY, 1.5, 0, 2 * Math.PI);
                ctx.fill();
            }
            ctx.fillStyle = '#FF91A4';
            ctx.beginPath();
            ctx.arc(flowerX - 7, flowerY + 2, 1, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        if (isChristmasGirl || isChristmasBoy) {
            this.drawSantaHat(ctx, drawY, earBounce);
        }
        
        // Draw princess crown for princess girl theme
        if (isPrincessGirl) {
            const crownY = drawY - this.size / 1.0 + earBounce * 0.3; // On top of head
            const crownWidth = 18;
            const crownHeight = 14;
            
            // Crown base (gold)
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.moveTo(this.position.x - crownWidth, crownY + crownHeight);
            ctx.lineTo(this.position.x - crownWidth, crownY + crownHeight * 0.6);
            ctx.lineTo(this.position.x - crownWidth * 0.6, crownY + crownHeight * 0.3);
            ctx.lineTo(this.position.x - crownWidth * 0.3, crownY + crownHeight * 0.5);
            ctx.lineTo(this.position.x, crownY); // Center peak
            ctx.lineTo(this.position.x + crownWidth * 0.3, crownY + crownHeight * 0.5);
            ctx.lineTo(this.position.x + crownWidth * 0.6, crownY + crownHeight * 0.3);
            ctx.lineTo(this.position.x + crownWidth, crownY + crownHeight * 0.6);
            ctx.lineTo(this.position.x + crownWidth, crownY + crownHeight);
            ctx.closePath();
            ctx.fill();
            
            // Crown outline
            ctx.strokeStyle = '#DAA520'; // Goldenrod
            ctx.lineWidth = 1.5;
            ctx.stroke();
            
            // Crown band (darker gold)
            ctx.fillStyle = '#DAA520';
            ctx.fillRect(this.position.x - crownWidth, crownY + crownHeight - 4, crownWidth * 2, 4);
            
            // Jewels on crown
            // Center jewel (pink diamond)
            ctx.fillStyle = '#FF69B4';
            ctx.beginPath();
            ctx.arc(this.position.x, crownY + 4, 3, 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 0.5;
            ctx.stroke();
            
            // Side jewels (purple)
            ctx.fillStyle = '#9370DB';
            ctx.beginPath();
            ctx.arc(this.position.x - crownWidth * 0.6, crownY + crownHeight * 0.5, 2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.position.x + crownWidth * 0.6, crownY + crownHeight * 0.5, 2, 0, 2 * Math.PI);
            ctx.fill();
            
            // Sparkle on top
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(this.position.x + 1, crownY + 1, 1.5, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        // Draw eyes (X eyes if dead, normal anime eyes if alive)
        const eyeSize = (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) ? 7 : 6;
        
        if (this.isDead) {
            // Draw X eyes for dead bunny
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            ctx.beginPath();
            // Left X
            ctx.moveTo(this.position.x - 9, drawY - this.size / 3 - 3);
            ctx.lineTo(this.position.x - 3, drawY - this.size / 3 + 3);
            ctx.moveTo(this.position.x - 3, drawY - this.size / 3 - 3);
            ctx.lineTo(this.position.x - 9, drawY - this.size / 3 + 3);
            // Right X
            ctx.moveTo(this.position.x + 3, drawY - this.size / 3 - 3);
            ctx.lineTo(this.position.x + 9, drawY - this.size / 3 + 3);
            ctx.moveTo(this.position.x + 9, drawY - this.size / 3 - 3);
            ctx.lineTo(this.position.x + 3, drawY - this.size / 3 + 3);
            ctx.stroke();
        } else if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
            // Kawaii large anime eyes with sparkles
            const eyeSpacing = 6;
            const eyeSize = 7;
            
            // Eye whites
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacing, drawY - this.size / 3, eyeSize, 0, 2 * Math.PI);
            ctx.arc(this.position.x + eyeSpacing, drawY - this.size / 3, eyeSize, 0, 2 * Math.PI);
            ctx.fill();
            
            // Dark blue pupils
            const pupilGradient = ctx.createRadialGradient(
                this.position.x - eyeSpacing, drawY - this.size / 3 - 1, 0,
                this.position.x - eyeSpacing, drawY - this.size / 3, 4.5
            );
            pupilGradient.addColorStop(0, '#000080');
            pupilGradient.addColorStop(1, '#000033');
            ctx.fillStyle = pupilGradient;
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacing, drawY - this.size / 3, 4.5, 0, 2 * Math.PI);
            ctx.fill();
            
            const pupilGradient2 = ctx.createRadialGradient(
                this.position.x + eyeSpacing, drawY - this.size / 3 - 1, 0,
                this.position.x + eyeSpacing, drawY - this.size / 3, 4.5
            );
            pupilGradient2.addColorStop(0, '#000080');
            pupilGradient2.addColorStop(1, '#000033');
            ctx.fillStyle = pupilGradient2;
            ctx.beginPath();
            ctx.arc(this.position.x + eyeSpacing, drawY - this.size / 3, 4.5, 0, 2 * Math.PI);
            ctx.fill();
            
            // Eye sparkles
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacing + 1.5, drawY - this.size / 3 - 2, 1.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.position.x + eyeSpacing + 1.5, drawY - this.size / 3 - 2, 1.5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacing - 1, drawY - this.size / 3 + 1, 0.8, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.position.x + eyeSpacing - 1, drawY - this.size / 3 + 1, 0.8, 0, 2 * Math.PI);
            ctx.fill();
            
            // Black eyelashes
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(this.position.x - eyeSpacing - 5, drawY - this.size / 3 - 4);
            ctx.lineTo(this.position.x - eyeSpacing - 3, drawY - this.size / 3 - 2);
            ctx.moveTo(this.position.x - eyeSpacing - 4, drawY - this.size / 3 - 5);
            ctx.lineTo(this.position.x - eyeSpacing - 2, drawY - this.size / 3 - 3);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(this.position.x + eyeSpacing + 5, drawY - this.size / 3 - 4);
            ctx.lineTo(this.position.x + eyeSpacing + 3, drawY - this.size / 3 - 2);
            ctx.moveTo(this.position.x + eyeSpacing + 4, drawY - this.size / 3 - 5);
            ctx.lineTo(this.position.x + eyeSpacing + 2, drawY - this.size / 3 - 3);
            ctx.stroke();
        } else {
            // Eye whites - larger and more expressive for kawaii/princess mode
            const eyeSpacing = (isKawaiiStyleGirl || isPrincessGirl) ? 6 : 5;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacing, drawY - this.size / 3, eyeSize, 0, 2 * Math.PI);
            ctx.arc(this.position.x + eyeSpacing, drawY - this.size / 3, eyeSize, 0, 2 * Math.PI);
            ctx.fill();
            
            // Eye pupils (dark blue for kawaii/princess mode, blue for others) - EXACTLY like image
            const pupilColor = (isKawaiiStyleGirl || isPrincessGirl) ? '#000080' : '#4169E1';
            const pupilDarkColor = (isKawaiiStyleGirl || isPrincessGirl) ? '#000033' : '#000080';
            
            const pupilSize = (isKawaiiStyleGirl || isPrincessGirl) ? 4.5 : 4;
            const eyeSpacingForPupil = (isKawaiiStyleGirl || isPrincessGirl) ? 6 : 5;
            const pupilGradient = ctx.createRadialGradient(
                this.position.x - eyeSpacingForPupil, drawY - this.size / 3 - 1, 0,
                this.position.x - eyeSpacingForPupil, drawY - this.size / 3, pupilSize
            );
            pupilGradient.addColorStop(0, pupilColor);
            pupilGradient.addColorStop(1, pupilDarkColor);
            ctx.fillStyle = pupilGradient;
            ctx.beginPath();
            ctx.arc(this.position.x - eyeSpacingForPupil, drawY - this.size / 3, pupilSize, 0, 2 * Math.PI);
            ctx.fill();
            
            const pupilGradient2 = ctx.createRadialGradient(
                this.position.x + eyeSpacingForPupil, drawY - this.size / 3 - 1, 0,
                this.position.x + eyeSpacingForPupil, drawY - this.size / 3, pupilSize
            );
            pupilGradient2.addColorStop(0, pupilColor);
            pupilGradient2.addColorStop(1, pupilDarkColor);
            ctx.fillStyle = pupilGradient2;
            ctx.beginPath();
            ctx.arc(this.position.x + eyeSpacingForPupil, drawY - this.size / 3, pupilSize, 0, 2 * Math.PI);
            ctx.fill();
            
            // Eyelashes for kawaii/princess mode - prominent black eyelashes matching image
            if (isKawaiiStyleGirl || isPrincessGirl) {
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = 2.5;
                const eyeSpacingForLashes = 6;
                // Left eye lashes (more prominent)
                ctx.beginPath();
                ctx.moveTo(this.position.x - eyeSpacingForLashes - 2, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x - eyeSpacingForLashes - 3, drawY - this.size / 3 - 6);
                ctx.moveTo(this.position.x - eyeSpacingForLashes, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x - eyeSpacingForLashes - 1, drawY - this.size / 3 - 6);
                ctx.moveTo(this.position.x - eyeSpacingForLashes + 2, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x - eyeSpacingForLashes + 1, drawY - this.size / 3 - 6);
                ctx.stroke();
                // Right eye lashes
                ctx.beginPath();
                ctx.moveTo(this.position.x + eyeSpacingForLashes - 2, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x + eyeSpacingForLashes - 1, drawY - this.size / 3 - 6);
                ctx.moveTo(this.position.x + eyeSpacingForLashes, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x + eyeSpacingForLashes + 1, drawY - this.size / 3 - 6);
                ctx.moveTo(this.position.x + eyeSpacingForLashes + 2, drawY - this.size / 3 - 2);
                ctx.lineTo(this.position.x + eyeSpacingForLashes + 3, drawY - this.size / 3 - 6);
                ctx.stroke();
            }
            
            // Eye sparkles/highlights
            const eyeSpacingForSparkles = (isKawaiiStyleGirl || isPrincessGirl) ? 6 : 5;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            if (isKawaiiStyleGirl || isPrincessGirl) {
                // Prominent sparkles for kawaii/princess mode
                ctx.arc(this.position.x - eyeSpacingForSparkles + 1, drawY - this.size / 3 - 2, 2, 0, 2 * Math.PI);
                ctx.arc(this.position.x + eyeSpacingForSparkles + 1, drawY - this.size / 3 - 2, 2, 0, 2 * Math.PI);
                // Small sparkles
                ctx.arc(this.position.x - eyeSpacingForSparkles - 2, drawY - this.size / 3 + 1, 1, 0, 2 * Math.PI);
                ctx.arc(this.position.x + eyeSpacingForSparkles + 2, drawY - this.size / 3 + 1, 1, 0, 2 * Math.PI);
            } else {
                // Regular sparkles
            ctx.arc(this.position.x - 4, drawY - this.size / 3 - 2, 1.5, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 8, drawY - this.size / 3 - 2, 1.5, 0, 2 * Math.PI);
            ctx.arc(this.position.x - 7, drawY - this.size / 3 + 1, 0.8, 0, 2 * Math.PI);
            ctx.arc(this.position.x + 5, drawY - this.size / 3 + 1, 0.8, 0, 2 * Math.PI);
            }
            ctx.fill();
        }
        
        if (isSummer && !this.isDead) {
            this.drawSunglasses(ctx, drawY);
        }
        
        // Draw cheeks/blush
        if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
            // Kawaii blush - rosy pink ellipses
            ctx.fillStyle = 'rgba(255, 192, 203, 0.8)';
            ctx.beginPath();
            ctx.ellipse(this.position.x - 16, drawY - this.size / 3 + 4, 4, 2.5, 0, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + 16, drawY - this.size / 3 + 4, 4, 2.5, 0, 0, 2 * Math.PI);
            ctx.fill();
        } else if (!isPrincessBoy) {
            // Blush for other modes (not princess boys)
            const blushColor = this.rabbitColor === 'pink' ? 'rgba(255, 182, 193, 0.7)' : 'rgba(176, 224, 230, 0.7)';
            ctx.fillStyle = blushColor;
            ctx.beginPath();
            ctx.ellipse(this.position.x - 16, drawY - this.size / 3 + 4, 4, 2.5, 0, 0, 2 * Math.PI);
            ctx.ellipse(this.position.x + 16, drawY - this.size / 3 + 4, 4, 2.5, 0, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        // Draw nose
        if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
            // Kawaii small pink triangle nose
            ctx.fillStyle = '#FFB6C1';
            ctx.beginPath();
            ctx.moveTo(this.position.x, drawY - this.size / 3 + 8);
            ctx.lineTo(this.position.x - 1.5, drawY - this.size / 3 + 6);
            ctx.lineTo(this.position.x + 1.5, drawY - this.size / 3 + 6);
            ctx.closePath();
            ctx.fill();
        } else {
            // Triangle nose for other modes
            const noseColor = this.rabbitColor === 'pink' ? '#ff1493' : '#4169E1';
            ctx.fillStyle = noseColor;
            ctx.beginPath();
            ctx.moveTo(this.position.x, drawY - this.size / 3 + 8);
            ctx.lineTo(this.position.x - 2, drawY - this.size / 3 + 6);
            ctx.lineTo(this.position.x + 2, drawY - this.size / 3 + 6);
            ctx.closePath();
            ctx.fill();
        }
        
        // Draw cute mouth
        if (isKawaiiStyleGirl || isPrincessGirl || isChristmasGirl) {
            // Kawaii gentle upward smile
            ctx.strokeStyle = '#FF91A4';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(this.position.x, drawY - this.size / 3 + 5, 3, 0.2, Math.PI - 0.2);
            ctx.stroke();
        } else {
            // Other modes mouth
            const mouthColor = this.rabbitColor === 'pink' ? '#ff1493' : '#4169E1';
            ctx.strokeStyle = mouthColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.position.x - 2, drawY - this.size / 3 + 6, 2, 0, Math.PI);
            ctx.arc(this.position.x + 2, drawY - this.size / 3 + 6, 2, 0, Math.PI);
            ctx.stroke();
        }

        if (isAutumn && !this.isDead) {
            this.drawRake(ctx, drawY);
        }
    }

    private drawRake(ctx: CanvasRenderingContext2D, drawY: number): void {
        const cx = this.position.x;
        const rakeWiggle = this.isMoving ? Math.sin(this.animationTime * 12) * 0.08 : 0;
        const handleTopX = cx + 10;
        const handleTopY = drawY + 4;
        const handleBottomX = cx + 18 + rakeWiggle * 20;
        const handleBottomY = drawY + this.size * 0.8;

        ctx.strokeStyle = '#6D4C41';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(handleTopX, handleTopY);
        ctx.lineTo(handleBottomX, handleBottomY);
        ctx.stroke();

        const rakeHeadY = handleBottomY;
        const rakeHeadX = handleBottomX;

        ctx.strokeStyle = '#616161';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rakeHeadX - 12, rakeHeadY);
        ctx.lineTo(rakeHeadX + 12, rakeHeadY);
        ctx.stroke();

        ctx.lineWidth = 1.5;
        for (let i = -5; i <= 5; i++) {
            ctx.beginPath();
            ctx.moveTo(rakeHeadX + i * 2.2, rakeHeadY);
            ctx.lineTo(rakeHeadX + i * 2.2 - 1.5, rakeHeadY + 9);
            ctx.stroke();
        }

        const pawColor = this.rabbitColor === 'pink' ? '#FFB6C1' : '#B0E0E6';
        ctx.fillStyle = pawColor;
        ctx.beginPath();
        ctx.ellipse(handleTopX + 1, handleTopY + 2, 4, 3, 0.4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = this.rabbitColor === 'pink' ? '#FF91A4' : '#87CEEB';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    private drawSunglasses(ctx: CanvasRenderingContext2D, drawY: number): void {
        const cx = this.position.x;
        const eyeY = drawY - this.size / 3;
        const eyeSpacing = 6;

        ctx.fillStyle = '#222222';
        ctx.beginPath();
        ctx.arc(cx - eyeSpacing, eyeY, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + eyeSpacing, eyeY, 5, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - eyeSpacing + 5, eyeY);
        ctx.lineTo(cx + eyeSpacing - 5, eyeY);
        ctx.stroke();
    }

    private drawSantaHat(ctx: CanvasRenderingContext2D, drawY: number, earBounce: number): void {
        const cx = this.position.x;
        const hatBaseY = drawY - this.size / 0.95 + earBounce * 0.3;
        const hatWidth = 19;

        // Red hat body with a droopy tip
        ctx.fillStyle = '#DC143C';
        ctx.beginPath();
        ctx.moveTo(cx - hatWidth * 0.9, hatBaseY + 7);
        ctx.lineTo(cx + hatWidth * 0.9, hatBaseY + 7);
        ctx.lineTo(cx + hatWidth * 0.35, hatBaseY - 10);
        ctx.quadraticCurveTo(cx + hatWidth * 0.95, hatBaseY - 6, cx + hatWidth * 1.05, hatBaseY - 14);
        ctx.quadraticCurveTo(cx + hatWidth * 0.2, hatBaseY - 18, cx - hatWidth * 0.25, hatBaseY - 8);
        ctx.closePath();
        ctx.fill();

        // White fur trim
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(cx, hatBaseY + 7, hatWidth * 0.95, 4, 0, 0, 2 * Math.PI);
        ctx.fill();

        // White pom-pom
        ctx.beginPath();
        ctx.arc(cx + hatWidth * 1.05, hatBaseY - 14, 4, 0, 2 * Math.PI);
        ctx.fill();
    }

    private drawPrincessSuit(ctx: CanvasRenderingContext2D, drawY: number): void {
        const cx = this.position.x;
        const bodyTopY = drawY - this.size / 10;
        const bodyW = this.size * 0.55;
        const bodyH = this.size * 0.85;
        const bodyBottomY = bodyTopY + bodyH;
        const legW = this.size * 0.12;
        const legH = this.size * 0.38;
        const legGap = this.size * 0.06;

        ctx.fillStyle = '#111111';

        // Black rectangle suit body
        ctx.fillRect(cx - bodyW / 2, bodyTopY, bodyW, bodyH);

        // Two black legs sticking out
        ctx.fillRect(cx - legGap - legW, bodyBottomY, legW, legH);
        ctx.fillRect(cx + legGap, bodyBottomY, legW, legH);
    }

    private drawPrincessBowTie(ctx: CanvasRenderingContext2D, drawY: number): void {
        const cx = this.position.x;
        const headRadius = this.size / 1.8;
        const tieY = drawY - this.size / 3 + headRadius + 1;

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(cx - 3.5, tieY, 3.5, 2, -0.15, 0, 2 * Math.PI);
        ctx.ellipse(cx + 3.5, tieY, 3.5, 2, 0.15, 0, 2 * Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, tieY, 1.5, 0, 2 * Math.PI);
        ctx.fill();
    }

    getBounds(): { x: number, y: number, width: number, height: number } {
        return {
            x: this.position.x - this.size / 2,
            y: this.position.y - this.size / 2,
            width: this.size,
            height: this.size
        };
    }
}