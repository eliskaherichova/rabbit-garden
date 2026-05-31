import { Rabbit } from './Player';
import { Carrot } from './Carrot';
import { InputHandler } from './InputHandler';
import { Vector2D } from './Vector2D';

type GameTheme = 'kawaii' | 'christmas' | 'princess' | 'summer' | 'spring' | 'autumn' | 'valentine' | 'halloween' | 'birthday' | 'kidsday' | 'mothersday';

export class Game {
    private static readonly BIRTHDAY_STORAGE_KEY = 'rabbitGardenBirthday';
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private rabbit!: Rabbit;
    private carrots!: Carrot[];
    private inputHandler: InputHandler;
    private lastTime: number = 0;
    private score: number = 0;
    private scoreElement: HTMLElement;
    private gameOver: boolean = false;
    private gameWon: boolean = false;
    private paused: boolean = false;
    private hearts: Vector2D[] = [];
    private stars: Vector2D[] = [];
    private animationTime: number = 0;
    private grassBlades: Array<{x: number, y: number, height: number, bend: number}> = [];
    private flowers: Array<{x: number, y: number, color: string}> = [];
    private gameStarted: boolean = false;
    private selectedNameIndex: number = 0;
    private rabbitNames: string[] = ['Eliška', 'Maya', 'Janka', 'Emilia', 'Eva', 'Lena', 'Peter', 'Luca', 'Samuel', 'Max', 'Oli'];
    private rabbitName: string = '';
    private currentTheme: GameTheme = 'kawaii';
    private themeSelector: HTMLSelectElement;
    private birthdayInput: HTMLInputElement;
    private birthdaySelector: HTMLElement;
    private currentDifficulty: 'easy' | 'medium' | 'hard' | 'extrahard' = 'medium';
    private windGusts: Array<{ x: number; y: number; width: number; height: number; direction: 1 | -1; speed: number }> = [];
    private windSpawnTimer = 0;
    private rabbitColorTheme: 'pink' | 'blue' = 'pink'; // Track selected name group color

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const context = canvas.getContext('2d');
        if (!context) {
            throw new Error('Could not get canvas context');
        }
        this.ctx = context;
        this.inputHandler = new InputHandler();
        
        // Get score element
        const scoreEl = document.getElementById('score');
        if (!scoreEl) {
            throw new Error('Could not find score element');
        }
        this.scoreElement = scoreEl;
        
        // Get theme selector
        const themeEl = document.getElementById('themeSelect') as HTMLSelectElement;
        if (!themeEl) {
            throw new Error('Could not find theme selector');
        }
        this.themeSelector = themeEl;

        const birthdayEl = document.getElementById('birthdayInput') as HTMLInputElement;
        if (!birthdayEl) {
            throw new Error('Could not find birthday input');
        }
        this.birthdayInput = birthdayEl;

        const birthdaySelectorEl = document.getElementById('birthdaySelector');
        if (!birthdaySelectorEl) {
            throw new Error('Could not find birthday selector');
        }
        this.birthdaySelector = birthdaySelectorEl;

        this.birthdayInput.max = this.formatDateForInput(this.getMaxBirthdayDate());
        const minDate = new Date();
        minDate.setFullYear(minDate.getFullYear() - 100);
        this.birthdayInput.min = this.formatDateForInput(minDate);

        const savedBirthday = this.loadBirthday();
        if (savedBirthday) {
            this.birthdayInput.value = this.clampBirthdayForInput(savedBirthday);
        }
        this.birthdayInput.addEventListener('change', () => {
            this.saveBirthday(this.birthdayInput.value);
            this.updateBirthdayHint();
        });
        this.updateBirthdayHint();
        
        document.querySelectorAll<HTMLButtonElement>('.difficultyBtn').forEach(btn => {
            btn.addEventListener('click', () => {
                const difficulty = btn.dataset.difficulty as 'easy' | 'medium' | 'hard' | 'extrahard';
                if (difficulty) {
                    this.setDifficulty(difficulty);
                    if (this.gameStarted && !this.gameOver && !this.gameWon) {
                        const settings = this.getDifficultySettings();
                        this.rabbit.maxHungerTime = settings.hungerTime;
                        this.rabbit.moveSpeed = settings.moveSpeed;
                    }
                }
                btn.blur();
            });
        });
        
        // Setup theme change listener
        this.themeSelector.addEventListener('change', () => {
            this.currentTheme = this.themeSelector.value as GameTheme;
            this.updateThemeTexts();
            if (this.gameStarted && !this.gameOver && !this.gameWon) {
                this.relayoutCarrotsForCurrentTheme();
            }
        });
        
        // Setup fullscreen button
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', () => {
                this.toggleFullscreen();
                (document.activeElement as HTMLElement)?.blur();
            });
            fullscreenBtn.addEventListener('keydown', (e) => {
                if (e.code === 'Space' || e.code === 'Enter') {
                    e.preventDefault();
                }
            });
        }
        
        // Setup home button (back to name selection)
        const homeBtn = document.getElementById('homeBtn');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => {
                if (this.gameStarted) {
                    this.goHome();
                }
                (document.activeElement as HTMLElement)?.blur();
            });
        }
        
        // Setup stop game button (pause / resume)
        const stopGameBtn = document.getElementById('stopGameBtn');
        if (stopGameBtn) {
            stopGameBtn.addEventListener('click', () => {
                if (this.gameStarted && !this.gameOver && !this.gameWon) {
                    this.paused = !this.paused;
                    this.updateStopButtonLabel();
                }
                (document.activeElement as HTMLElement)?.blur();
            });
        }
        
        // Setup exit fullscreen button
        const exitFullscreenBtn = document.getElementById('exitFullscreenBtn');
        if (exitFullscreenBtn) {
            exitFullscreenBtn.addEventListener('click', () => {
                this.exitFullscreen();
                (document.activeElement as HTMLElement)?.blur();
            });
        }
        
        // Listen for fullscreen changes to hide/show buttons
        document.addEventListener('fullscreenchange', () => {
            this.updateButtonsVisibility();
        });
        document.addEventListener('webkitfullscreenchange', () => {
            this.updateButtonsVisibility();
        });
        document.addEventListener('mozfullscreenchange', () => {
            this.updateButtonsVisibility();
        });
        document.addEventListener('MSFullscreenChange', () => {
            this.updateButtonsVisibility();
        });

        window.addEventListener('resize', () => {
            this.updateOverlayButtonPositions();
        });

        this.updateSeasonalThemeVisibility();

        // Initialize theme texts
        this.updateThemeTexts();
        
        // Initialize game objects
        this.initializeGame();
        
        // Initial button visibility update
        this.updateButtonsVisibility();
    }

    private setDifficulty(difficulty: 'easy' | 'medium' | 'hard' | 'extrahard'): void {
        this.currentDifficulty = difficulty;
        document.querySelectorAll('.difficultyBtn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-difficulty') === difficulty);
        });
    }

    private getDifficultySettings(): { insectChance: number; rottenChance: number; hungerTime: number; moveSpeed: number } {
        switch (this.currentDifficulty) {
            case 'easy':
                return { insectChance: 0.15, rottenChance: 0.1, hungerTime: 7, moveSpeed: 180 };
            case 'hard':
            case 'extrahard':
                return { insectChance: 0.35, rottenChance: 0.3, hungerTime: 4, moveSpeed: 110 };
            default:
                return { insectChance: 0.25, rottenChance: 0.2, hungerTime: 5, moveSpeed: 150 };
        }
    }

    private getThemeRabbitStartY(): number {
        return this.currentTheme === 'summer' ? this.canvas.height * 0.55 : this.canvas.height / 2;
    }

    private getCarrotLayoutPositions(rabbitStartY: number): Vector2D[] {
        const positions: Vector2D[] = [];

        if (this.currentTheme === 'summer') {
            const sandTop = this.canvas.height * 0.34;
            const spacingX = 115;
            const spacingY = 72;
            const carrotStartX = 85;
            const carrotStartY = sandTop + 80;

            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 6; col++) {
                    const x = carrotStartX + col * spacingX;
                    const y = carrotStartY + row * spacingY;

                    if (y < sandTop + 40) {
                        continue;
                    }
                    if (Math.abs(x - this.canvas.width / 2) < 50 &&
                        Math.abs(y - rabbitStartY) < 50) {
                        continue;
                    }
                    positions.push(new Vector2D(x, y));
                }
            }
        } else {
            const spacing = 120;
            const gridStartX = 100;
            const gridStartY = 100;

            for (let row = 0; row < 4; row++) {
                for (let col = 0; col < 6; col++) {
                    const x = gridStartX + col * spacing;
                    const y = gridStartY + row * spacing;

                    if (Math.abs(x - this.canvas.width / 2) < 50 &&
                        Math.abs(y - this.canvas.height / 2) < 50) {
                        continue;
                    }
                    positions.push(new Vector2D(x, y));
                }
            }
        }

        return positions;
    }

    private relayoutCarrotsForCurrentTheme(): void {
        const startY = this.getThemeRabbitStartY();
        const remaining = this.carrots.filter(c => !c.isEaten);
        const positions = this.getCarrotLayoutPositions(startY);
        const newCarrots: Carrot[] = [];

        for (let i = 0; i < remaining.length && i < positions.length; i++) {
            const old = remaining[i];
            newCarrots.push(new Carrot(positions[i].x, positions[i].y, old.hasInsect, old.isRotten));
        }

        const startCarrot = new Carrot(this.canvas.width / 2, startY, false, false);
        newCarrots.push(startCarrot);

        this.carrots = newCarrots;
        this.rabbit.position = new Vector2D(this.canvas.width / 2, startY);
        this.rabbit.currentCarrot = startCarrot;
    }

    private initializeGame(): void {
        // Reset game state
        this.gameOver = false;
        this.gameWon = false;
        this.paused = false;
        this.score = 0;
        this.hearts = [];
        this.stars = [];
        this.animationTime = 0;
        this.windGusts = [];
        this.windSpawnTimer = 0;
        this.updateScore();
        
        // Create rabbit — summer starts on the sand; all other themes at canvas centre
        const startY = this.getThemeRabbitStartY();
        this.rabbit = new Rabbit(this.canvas.width / 2, startY);
        const difficulty = this.getDifficultySettings();
        this.rabbit.maxHungerTime = difficulty.hungerTime;
        this.rabbit.moveSpeed = difficulty.moveSpeed;
        
        this.carrots = [];
        const positions = this.getCarrotLayoutPositions(startY);
        for (const pos of positions) {
            const hasInsect = Math.random() < difficulty.insectChance;
            const isRotten = Math.random() < difficulty.rottenChance;
            this.carrots.push(new Carrot(pos.x, pos.y, hasInsect, isRotten));
        }
        
        // Ensure rabbit starts on a safe carrot
        const startCarrot = new Carrot(this.canvas.width / 2, startY, false, false);
        this.carrots.push(startCarrot);
        this.rabbit.currentCarrot = startCarrot;
        
        // Generate fixed grass blades
        this.grassBlades = [];
        for (let i = 0; i < 150; i++) {
            this.grassBlades.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height + this.canvas.height * 0.2,
                height: 5 + Math.random() * 8,
                bend: (Math.random() - 0.5) * 3
            });
        }
        
        // Generate fixed flowers
        this.flowers = [];
        const flowerColors = ['#ff69b4', '#ffb6c1', '#ffc0cb', '#ffffff'];
        for (let i = 0; i < 8; i++) {
            this.flowers.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height * 0.7 + this.canvas.height * 0.3,
                color: flowerColors[Math.floor(Math.random() * flowerColors.length)]
            });
        }
        
        // Add cute floating hearts around the screen
        for (let i = 0; i < 5; i++) {
            this.hearts.push(new Vector2D(
                Math.random() * this.canvas.width,
                Math.random() * this.canvas.height
            ));
        }

        this.updateStopButtonLabel();
    }

    public start(): void {
        this.gameLoop(0);
    }

    private gameLoop(currentTime: number): void {
        const deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    private update(deltaTime: number): void {
        this.animationTime += deltaTime; // Always update animation time
        this.inputHandler.update(); // Update input handler for just pressed keys
        
        if (!this.gameStarted) {
            // Handle name selection
            this.updateNameSelection();
            return;
        }
        
        if (this.gameOver) {
            if (this.inputHandler.isKeyJustPressed('Space') || this.inputHandler.isKeyJustPressed('Enter')) {
                this.restartCurrentGame();
            }
            return;
        }
        
        if (this.gameWon) {
            if (this.inputHandler.isKeyJustPressed('Space') || this.inputHandler.isKeyJustPressed('Enter')) {
                this.returnToNameSelection();
            }
            return;
        }
        
        // Check for pause toggle (P key)
        if (this.inputHandler.isKeyJustPressed('KeyP')) {
            this.paused = !this.paused;
            this.updateStopButtonLabel();
        }
        
        // Skip game updates when paused
        if (this.paused) {
            return;
        }
        
        this.rabbit.update(deltaTime, this.inputHandler, this.canvas.width, this.canvas.height, this.gameWon);
        this.updateWindGusts(deltaTime);
        this.applyWind(deltaTime);
        
        // Update floating hearts
        for (const heart of this.hearts) {
            heart.y += Math.sin(this.animationTime * 2 + heart.x * 0.01) * 20 * deltaTime;
            if (heart.y > this.canvas.height + 20) {
                heart.y = -20;
                heart.x = Math.random() * this.canvas.width;
            }
        }
        
        // Check for hunger death
        if (this.rabbit.isDead && !this.gameOver) {
            this.gameOver = true;
        }
        
        // Automatically eat carrots when player gets close (no Space key needed)
        for (const carrot of this.carrots) {
            if (!carrot.isEaten && carrot.distanceTo(this.rabbit.position) < 35) {
                if (carrot.isSafeToJumpOn()) {
                    // Safe carrot - eat it, score points, and reset hunger
                    carrot.isEaten = true;
                    this.rabbit.eatCarrot(); // Reset hunger timer
                    this.score += 10;
                    this.updateScore();
                    this.addStars(carrot.position);
                    
                    // Check win condition
                    // Win if: all safe carrots eaten OR all remaining fresh carrots have bugs
                    const freshCarrots = this.carrots.filter(c => !c.isRotten && !c.isEaten);
                    const safeCarrots = this.carrots.filter(c => c.isSafeToJumpOn() && !c.isEaten);
                    const freshCarrotsWithBugs = freshCarrots.filter(c => c.hasInsect);
                    
                    // Win if no safe carrots left (all eaten) OR all remaining fresh carrots have bugs
                    if (safeCarrots.length === 0) {
                        // All safe carrots are eaten - player wins
                        this.gameWon = true;
                        console.log('Player won: All safe carrots eaten!');
                    } else if (freshCarrots.length > 0 && freshCarrotsWithBugs.length === freshCarrots.length) {
                        // All remaining fresh carrots have bugs - player wins
                        this.gameWon = true;
                        console.log('Player won: All remaining fresh carrots have bugs!');
                    }
                } else {
                    // Dangerous carrot - game over
                    this.gameOver = true;
                }
                break; // Only eat one carrot per frame
            }
        }
        
        // Update insect animations
        for (const carrot of this.carrots) {
            carrot.updateInsect(deltaTime, this.carrots, this.currentTheme);
        }
        
        // Check win condition continuously (bugs might jump to all remaining fresh carrots)
        if (!this.gameWon && !this.gameOver) {
            const freshCarrots = this.carrots.filter(c => !c.isRotten && !c.isEaten);
            const safeCarrots = this.carrots.filter(c => c.isSafeToJumpOn() && !c.isEaten);
            const freshCarrotsWithBugs = freshCarrots.filter(c => c.hasInsect);
            
            // Win if no safe carrots left (all eaten) OR all remaining fresh carrots have bugs
            if (safeCarrots.length === 0) {
                // All safe carrots are eaten - player wins
                this.gameWon = true;
                console.log('Player won: All safe carrots eaten (continuous check)!');
            } else if (freshCarrots.length > 0 && freshCarrotsWithBugs.length === freshCarrots.length) {
                // All remaining fresh carrots have bugs - player wins
                this.gameWon = true;
                console.log('Player won: All remaining fresh carrots have bugs (continuous check)!');
            }
        }
        
        // Update star animations
        for (let i = this.stars.length - 1; i >= 0; i--) {
            const star = this.stars[i];
            star.y -= 50 * deltaTime; // Float upward
            if (star.y < -20) {
                this.stars.splice(i, 1);
            }
        }
    }

    private render(): void {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (!this.gameStarted) {
            this.drawNameSelectionScreen();
            return;
        }
        
        // Draw game over or win screen first (early return)
        if (this.gameOver) {
            this.drawGameOverScreen();
            return;
        }
        
        if (this.gameWon) {
            this.drawWinScreen();
            return;
        }
        
        // Draw background based on theme (always grass for kawaii theme when playing)
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        
        if (this.currentTheme === 'christmas') {
            // Christmas snowy background
            gradient.addColorStop(0, '#2F4F4F'); // Dark slate gray (winter sky)
            gradient.addColorStop(0.3, '#FFFFFF'); // White (snow)
            gradient.addColorStop(1, '#F0F8FF'); // Alice blue (snowy ground)
        } else if (this.currentTheme === 'princess') {
            // Princess magical castle background
            gradient.addColorStop(0, '#FFB6C1'); // Light pink sky
            gradient.addColorStop(0.3, '#DDA0DD'); // Plum purple
            gradient.addColorStop(0.6, '#E6E6FA'); // Lavender
            gradient.addColorStop(1, '#98FB98'); // Pale green garden
        } else if (this.currentTheme === 'summer') {
            // Beach background - small strip of water, mostly sand
            gradient.addColorStop(0, '#87CEEB'); // Sky blue
            gradient.addColorStop(0.18, '#4FC3F7'); // Ocean
            gradient.addColorStop(0.26, '#0288D1'); // Deep water
            gradient.addColorStop(0.3, '#E8C872'); // Wet sand
            gradient.addColorStop(1, '#EDC9AF'); // Beach sand
        } else if (this.currentTheme === 'spring') {
            // Spring garden — soft sky and pale green meadow
            gradient.addColorStop(0, '#B3E5FC'); // Light sky blue
            gradient.addColorStop(0.25, '#E8F5E9'); // Very pale green
            gradient.addColorStop(0.55, '#DCEDC8'); // Soft light green
            gradient.addColorStop(1, '#C5E1A5'); // Light meadow green
        } else if (this.currentTheme === 'autumn') {
            // Autumn — warm sky fading into orange grass
            gradient.addColorStop(0, '#FFF3E0'); // Pale amber sky
            gradient.addColorStop(0.25, '#FFE0B2'); // Light orange
            gradient.addColorStop(0.55, '#FFB74D'); // Golden orange
            gradient.addColorStop(1, '#FF9800'); // Orange grass
        } else if (this.currentTheme === 'valentine') {
            // Valentine — soft pink romantic sky and ground
            gradient.addColorStop(0, '#FFB6C1'); // Light pink sky
            gradient.addColorStop(0.35, '#FFC0CB'); // Pink
            gradient.addColorStop(0.65, '#FFE4EC'); // Misty rose
            gradient.addColorStop(1, '#FFF0F5'); // Lavender blush ground
        } else if (this.currentTheme === 'halloween') {
            // Halloween — dusky sky fading into orange grass
            gradient.addColorStop(0, '#4A148C'); // Deep purple sky
            gradient.addColorStop(0.2, '#6A1B9A'); // Purple
            gradient.addColorStop(0.45, '#FF8F00'); // Orange horizon
            gradient.addColorStop(1, '#E65100'); // Orange grass
        } else if (this.currentTheme === 'birthday') {
            gradient.addColorStop(0, '#FF6B6B');
            gradient.addColorStop(0.2, '#FFE66D');
            gradient.addColorStop(0.4, '#4ECDC4');
            gradient.addColorStop(0.6, '#FF9FF3');
            gradient.addColorStop(0.8, '#54A0FF');
            gradient.addColorStop(1, '#5CD85A');
        } else if (this.currentTheme === 'kidsday') {
            gradient.addColorStop(0, '#81D4FA');
            gradient.addColorStop(0.3, '#B3E5FC');
            gradient.addColorStop(0.55, '#C8E6C9');
            gradient.addColorStop(1, '#A5D6A7');
        } else if (this.currentTheme === 'mothersday') {
            gradient.addColorStop(0, '#F48FB1');
            gradient.addColorStop(0.3, '#F06292');
            gradient.addColorStop(0.6, '#F8BBD9');
            gradient.addColorStop(1, '#FCE4EC');
        } else {
            // Kawaii garden background (always grass when playing)
            gradient.addColorStop(0, '#87CEEB'); // Sky blue
            gradient.addColorStop(0.3, '#90EE90'); // Light green
            gradient.addColorStop(1, '#228B22'); // Forest green
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw decorations based on theme
        if (this.currentTheme === 'christmas') {
            if (this.currentDifficulty === 'extrahard') {
                this.drawWindySnowflakes();
            } else {
                this.drawSnowflakes();
            }
        } else if (this.currentTheme === 'princess') {
            this.drawSparkles();
            this.drawGrass();
        } else if (this.currentTheme === 'summer') {
            this.drawBeach();
        } else if (this.currentTheme === 'spring') {
            this.drawSpringGarden();
        } else if (this.currentTheme === 'autumn') {
            this.drawAutumnGarden();
        } else if (this.currentTheme === 'valentine') {
            this.drawValentineSetting();
        } else if (this.currentTheme === 'halloween') {
            this.drawHalloweenGarden();
        } else if (this.currentTheme === 'birthday') {
            this.drawBirthdaySetting();
        } else if (this.currentTheme === 'kidsday') {
            this.drawKidsDayGarden();
        } else if (this.currentTheme === 'mothersday') {
            this.drawMothersDaySetting();
        } else {
            // Always draw grass when playing (grass background for all names)
            this.drawGrass();
            this.drawHearts();
        }

        // Draw carrots or pumpkins
        for (const carrot of this.carrots) {
            carrot.render(this.ctx, this.currentTheme);
        }
        
        // Draw rabbit with bounce animation
        this.rabbit.render(this.ctx, this.currentTheme);

        if (this.currentDifficulty === 'extrahard') {
            this.drawWindEffect();
        }
        
        // Draw stars
        this.drawStars();
        
        // Draw eating indicator circle when near a carrot
        if (!this.gameOver && !this.gameWon && !this.paused) {
            for (const carrot of this.carrots) {
                if (!carrot.isEaten && carrot.distanceTo(this.rabbit.position) < 35) {
                    this.ctx.strokeStyle = carrot.isSafeToJumpOn() ? '#00ff00' : '#ff0000';
                    this.ctx.lineWidth = 3;
                    this.ctx.setLineDash([5, 5]);
                    this.ctx.beginPath();
                    this.ctx.arc(this.rabbit.position.x, this.rabbit.position.y, 30, 0, 2 * Math.PI);
                    this.ctx.stroke();
                    this.ctx.setLineDash([]);
                    
                    // Show eating indicator
                    this.ctx.fillStyle = carrot.isSafeToJumpOn() ? '#00aa00' : '#aa0000';
                    this.ctx.font = 'bold 12px Arial';
                    this.ctx.textAlign = 'center';
                    const message = this.getNearFoodMessage(carrot.isSafeToJumpOn());
                    this.ctx.fillText(message, this.rabbit.position.x, this.rabbit.position.y - 45);
                    break;
                }
            }
        }
        
        // Instructions are now handled by HTML - don't draw over game area
        
        // Draw hunger indicator
        if (!this.gameOver && !this.gameWon && !this.paused) {
            this.drawHungerBar();
            if (this.currentDifficulty === 'extrahard') {
                this.drawWindIndicator();
            }
        }
        
        // Draw pause screen if paused
        if (this.paused) {
            this.drawPauseScreen();
        }
        
        // Reset text alignment
        this.ctx.textAlign = 'left';
    }

    private updateScore(): void {
        this.scoreElement.textContent = this.score.toString();
    }
    
    private addStars(position: Vector2D): void {
        for (let i = 0; i < 3; i++) {
            this.stars.push(new Vector2D(
                position.x + (Math.random() - 0.5) * 40,
                position.y + (Math.random() - 0.5) * 40
            ));
        }
    }
    
    private getThemeFoodWords(): { singular: string; plural: string; emoji: string } {
        switch (this.currentTheme) {
            case 'halloween':
                return { singular: 'pumpkin', plural: 'pumpkins', emoji: '🎃' };
            case 'birthday':
                return { singular: 'cake', plural: 'cakes', emoji: '🎂' };
            case 'kidsday':
                return { singular: 'cookie', plural: 'cookies', emoji: '🍪' };
            case 'mothersday':
                return { singular: 'heart cake', plural: 'heart cakes', emoji: '💗' };
            default:
                return { singular: 'carrot', plural: 'carrots', emoji: '🥕' };
        }
    }

    private getNearFoodMessage(isSafe: boolean): string {
        const food = this.getThemeFoodWords();
        if (isSafe) {
            return `✨ Yummy ${food.singular}! ${food.emoji}💖`;
        }
        return `⚠️ Buggy ${food.singular}! Don't eat! 🐛`;
    }

    private getDangerInstruction(): string {
        const food = this.getThemeFoodWords();
        return `⚠️ Don't eat rotten ${food.plural} or ${food.plural} with bugs! 🐛`;
    }

    private drawHearts(): void {
        for (const heart of this.hearts) {
            this.drawHeart(heart.x, heart.y, 8);
        }
    }
    
    private drawHeart(x: number, y: number, size: number, color: string = '#ff69b4'): void {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + size / 4);
        this.ctx.quadraticCurveTo(x, y, x + size / 2, y);
        this.ctx.quadraticCurveTo(x + size, y, x + size, y + size / 4);
        this.ctx.quadraticCurveTo(x + size, y + size / 2, x + size / 2, y + size);
        this.ctx.quadraticCurveTo(x, y + size / 2, x, y + size / 4);
        this.ctx.fill();
    }
    
    private drawMiniCrown(x: number, y: number, size: number): void {
        // Draw a small crown decoration
        this.ctx.fillStyle = '#FFD700'; // Gold
        this.ctx.beginPath();
        this.ctx.moveTo(x - size, y + size / 2);
        this.ctx.lineTo(x - size, y);
        this.ctx.lineTo(x - size / 2, y + size / 3);
        this.ctx.lineTo(x, y - size / 3);
        this.ctx.lineTo(x + size / 2, y + size / 3);
        this.ctx.lineTo(x + size, y);
        this.ctx.lineTo(x + size, y + size / 2);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Add a jewel
        this.ctx.fillStyle = '#FF69B4';
        this.ctx.beginPath();
        this.ctx.arc(x, y + size / 6, 2, 0, 2 * Math.PI);
        this.ctx.fill();
    }
    
    private drawSparkles(): void {
        // Draw magical sparkles for princess theme
        const sparkleTime = this.animationTime * 2;
        for (let i = 0; i < 30; i++) {
            const x = (i * 97 + sparkleTime * 20) % this.canvas.width;
            const y = (i * 73 + Math.sin(sparkleTime + i) * 30) % (this.canvas.height * 0.6);
            const size = 3 + Math.sin(sparkleTime * 3 + i) * 2;
            const alpha = 0.5 + Math.sin(sparkleTime * 2 + i * 0.5) * 0.5;
            
            // Draw sparkle star
            this.ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`; // Gold
            this.ctx.beginPath();
            for (let j = 0; j < 4; j++) {
                const angle = (j * 90) * Math.PI / 180;
                const px = x + Math.cos(angle) * size;
                const py = y + Math.sin(angle) * size;
                if (j === 0) this.ctx.moveTo(px, py);
                else this.ctx.lineTo(px, py);
                // Inner point
                const innerAngle = (j * 90 + 45) * Math.PI / 180;
                const ipx = x + Math.cos(innerAngle) * (size * 0.3);
                const ipy = y + Math.sin(innerAngle) * (size * 0.3);
                this.ctx.lineTo(ipx, ipy);
            }
            this.ctx.closePath();
            this.ctx.fill();
            
            // Add a diamond sparkle too
            if (i % 3 === 0) {
                this.ctx.fillStyle = `rgba(255, 182, 193, ${alpha * 0.8})`; // Pink
                this.ctx.beginPath();
                this.ctx.moveTo(x + 20, y - size);
                this.ctx.lineTo(x + 20 + size * 0.5, y);
                this.ctx.lineTo(x + 20, y + size);
                this.ctx.lineTo(x + 20 - size * 0.5, y);
                this.ctx.closePath();
                this.ctx.fill();
            }
        }
    }
    
    private drawStars(): void {
        for (const star of this.stars) {
            this.drawStar(star.x, star.y, 8, '#ffd700');
        }
    }
    
    private drawStar(x: number, y: number, size: number, color: string): void {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i * 144 - 90) * Math.PI / 180;
            const px = x + Math.cos(angle) * size;
            const py = y + Math.sin(angle) * size;
            if (i === 0) this.ctx.moveTo(px, py);
            else this.ctx.lineTo(px, py);
        }
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    private drawGameOverScreen(): void {
        const food = this.getThemeFoodWords();

        // Semi-transparent overlay
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Game over message (different for hunger vs poison)
        this.ctx.fillStyle = '#ff4444';
        this.ctx.font = 'bold 48px Arial';
        this.ctx.textAlign = 'center';
        
        if (this.rabbit.isDead) {
            // Death by hunger
            this.ctx.fillText('💀 STARVED! 💀', this.canvas.width / 2, this.canvas.height / 2 - 60);
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.fillText('You died from hunger!', this.canvas.width / 2, this.canvas.height / 2 - 20);
            
            this.ctx.font = '18px Arial';
            this.ctx.fillText(`🍽️ You needed to eat more ${food.plural}! ${food.emoji}💀`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        } else {
            // Death by poison
            this.ctx.fillText('💥 OOPS! 💥', this.canvas.width / 2, this.canvas.height / 2 - 60);
            
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 24px Arial';
            this.ctx.fillText(`You ate a yucky ${food.singular}!`, this.canvas.width / 2, this.canvas.height / 2 - 20);
            
            this.ctx.font = '18px Arial';
            this.ctx.fillText(`🐛 Bugs and rotten ${food.plural} are not tasty! 🤢`, this.canvas.width / 2, this.canvas.height / 2 + 20);
        }
        
        this.ctx.fillStyle = '#ffff44';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText('Press SPACE or ENTER to try again! 🎮', this.canvas.width / 2, this.canvas.height / 2 + 60);
        
        this.ctx.textAlign = 'left';
    }
    
    private drawWinScreen(): void {
        console.log('Drawing win screen...');
        const food = this.getThemeFoodWords();
        
        // Background gradient based on rabbit color theme
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        if (this.rabbitColorTheme === 'blue') {
            // Light blue gradient for blue rabbit group
            gradient.addColorStop(0, '#B0E0E6'); // Powder blue (top)
            gradient.addColorStop(0.5, '#87CEEB'); // Sky blue
            gradient.addColorStop(1, '#4169E1'); // Royal blue (bottom)
        } else {
            // Pink gradient for pink rabbit group
            gradient.addColorStop(0, '#C2185B'); // Dark pink (top)
            gradient.addColorStop(0.5, '#E91E63'); // Medium pink
            gradient.addColorStop(1, '#FFC0CB'); // Light pink (bottom)
        }
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Main "YOU WIN!" message - make it very prominent
        this.ctx.textAlign = 'center';
        this.ctx.fillStyle = '#44ff44';
        this.ctx.font = 'bold 72px Arial';
        this.ctx.strokeStyle = '#228B22';
        this.ctx.lineWidth = 6;
        const winText = 'YOU WIN! 🎉';
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2 - 100;
        this.ctx.strokeText(winText, centerX, centerY);
        this.ctx.fillText(winText, centerX, centerY);
        
        // Win message
        this.ctx.fillStyle = '#4444ff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.strokeStyle = 'transparent';
        this.ctx.fillText('✨NOM NOM! ✨', this.canvas.width / 2, this.canvas.height / 2 - 40);
        
        this.ctx.font = '20px Arial';
        const winFoodMessage = this.currentTheme === 'kawaii'
            ? 'You nommed all the kawaii carrots!'
            : `You nommed all the ${food.plural}! ${food.emoji}`;
        this.ctx.fillText(winFoodMessage, this.canvas.width / 2, this.canvas.height / 2);
        
        this.ctx.font = '18px Arial';
        this.ctx.fillText(`🐰 ${this.rabbitName} is such a kawaii bunny! ${food.emoji}🌸✨`, this.canvas.width / 2, this.canvas.height / 2 + 40);
        
        this.ctx.fillStyle = '#ff6644';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText('Press SPACE or ENTER to choose a new name! 🎮', this.canvas.width / 2, this.canvas.height / 2 + 80);
        
        this.ctx.textAlign = 'left';
    }
    
    private drawPauseScreen(): void {
        // Semi-transparent overlay
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Pause message
        this.ctx.fillStyle = '#ffff44';
        this.ctx.font = 'bold 64px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.strokeStyle = '#ffaa00';
        this.ctx.lineWidth = 6;
        const pauseText = 'PAUSED';
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        this.ctx.strokeText(pauseText, centerX, centerY);
        this.ctx.fillText(pauseText, centerX, centerY);
        
        // Instruction
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.strokeStyle = 'transparent';
        this.ctx.fillText('Press P or click Stop game to resume', centerX, centerY + 60);
        
        this.ctx.textAlign = 'left';
    }
    
    private drawGrass(bladeColor: string = '#2d5a2d', drawFlowers: boolean = true): void {
        // Draw cute grass blades in fixed positions
        this.ctx.strokeStyle = bladeColor;
        this.ctx.lineWidth = 2;
        
        for (const grass of this.grassBlades) {
            this.ctx.beginPath();
            this.ctx.moveTo(grass.x, grass.y);
            this.ctx.lineTo(grass.x + grass.bend, grass.y - grass.height);
            this.ctx.stroke();
        }
        
        if (drawFlowers) {
            // Draw some cute flowers in fixed positions
            for (const flower of this.flowers) {
                this.drawFlower(flower.x, flower.y, flower.color);
            }
        }
    }
    
    private drawFlower(x: number, y: number, color: string): void {
        // Draw flower petals
        this.ctx.fillStyle = color;
        for (let i = 0; i < 6; i++) {
            const angle = (i * 60) * Math.PI / 180;
            const px = x + Math.cos(angle) * 8;
            const py = y + Math.sin(angle) * 8;
            
            this.ctx.beginPath();
            this.ctx.arc(px, py, 4, 0, 2 * Math.PI);
            this.ctx.fill();
        }
        
        // Draw flower center
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(x, y, 3, 0, 2 * Math.PI);
        this.ctx.fill();
    }

    private drawSun(x: number, y: number, radius: number): void {
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.strokeStyle = '#FFA500';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const angle = (i * 45) * Math.PI / 180;
            this.ctx.beginPath();
            this.ctx.moveTo(x + Math.cos(angle) * (radius + 2), y + Math.sin(angle) * (radius + 2));
            this.ctx.lineTo(x + Math.cos(angle) * (radius + 6), y + Math.sin(angle) * (radius + 6));
            this.ctx.stroke();
        }
    }

    private drawBeach(): void {
        const waterLine = this.canvas.height * 0.28;

        // Sun
        this.drawSun(680, 55, 32);

        // Animated ocean waves (thin water strip)
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        this.ctx.lineWidth = 2;
        for (let wave = 0; wave < 2; wave++) {
            const baseY = waterLine - 4 - wave * 8;
            this.ctx.beginPath();
            for (let x = 0; x <= this.canvas.width; x += 8) {
                const y = baseY + Math.sin(x * 0.025 + this.animationTime * 2.5 + wave) * 5;
                if (x === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
            }
            this.ctx.stroke();
        }

        // Beach umbrella
        const umbrellaX = 90;
        const umbrellaY = this.canvas.height * 0.42;
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(umbrellaX, umbrellaY);
        this.ctx.lineTo(umbrellaX, umbrellaY + 45);
        this.ctx.stroke();
        this.ctx.fillStyle = '#FF6B6B';
        this.ctx.beginPath();
        this.ctx.arc(umbrellaX, umbrellaY, 28, Math.PI, 0);
        this.ctx.fill();
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(umbrellaX, umbrellaY, 28, Math.PI, Math.PI * 1.35);
        this.ctx.fill();

        // Shells on the sand
        const shells = [
            { x: 180, y: 380 }, { x: 520, y: 420 }, { x: 700, y: 360 },
            { x: 320, y: 480 }, { x: 610, y: 520 }, { x: 450, y: 560 },
            { x: 150, y: 540 }, { x: 730, y: 480 }
        ];
        for (const shell of shells) {
            this.ctx.fillStyle = '#FFE4C4';
            this.ctx.beginPath();
            this.ctx.ellipse(shell.x, shell.y, 7, 5, 0, 0, 2 * Math.PI);
            this.ctx.fill();
            this.ctx.strokeStyle = '#DEB887';
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }
    }

    private drawButterfly(x: number, y: number, size: number, wingColor: string): void {
        const flap = 0.5 + Math.sin(this.animationTime * 10 + x * 0.1) * 0.35;

        this.ctx.fillStyle = wingColor;
        this.ctx.beginPath();
        this.ctx.ellipse(x - size, y, size * flap, size * 0.75, -0.4, 0, 2 * Math.PI);
        this.ctx.ellipse(x - size * 0.45, y - size * 0.55, size * 0.55 * flap, size * 0.45, -0.2, 0, 2 * Math.PI);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(x + size, y, size * flap, size * 0.75, 0.4, 0, 2 * Math.PI);
        this.ctx.ellipse(x + size * 0.45, y - size * 0.55, size * 0.55 * flap, size * 0.45, 0.2, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = '#333333';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y, 1.5, size * 0.9, 0, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.strokeStyle = '#333333';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size * 0.8);
        this.ctx.quadraticCurveTo(x - 3, y - size * 1.3, x - 5, y - size * 1.5);
        this.ctx.moveTo(x, y - size * 0.8);
        this.ctx.quadraticCurveTo(x + 3, y - size * 1.3, x + 5, y - size * 1.5);
        this.ctx.stroke();
    }

    private drawSpringGarden(): void {
        this.drawGrass('#AED581');

        const springFlowers = [
            { x: 60, y: 520, color: '#FF69B4' }, { x: 140, y: 480, color: '#FFD700' },
            { x: 220, y: 540, color: '#DA70D6' }, { x: 680, y: 500, color: '#FFB6C1' },
            { x: 740, y: 560, color: '#FFFFFF' }, { x: 620, y: 530, color: '#FF91A4' },
            { x: 350, y: 570, color: '#FFD700' }, { x: 480, y: 510, color: '#E040FB' },
            { x: 90, y: 380, color: '#FFC0CB' }, { x: 710, y: 400, color: '#FFF176' },
            { x: 180, y: 350, color: '#FFFFFF' }, { x: 580, y: 370, color: '#FF69B4' }
        ];
        for (const f of springFlowers) {
            this.drawFlower(f.x, f.y, f.color);
        }

        const butterflies = [
            { x: 150, y: 180, size: 10, color: '#FF69B4', speed: 1.2 },
            { x: 400, y: 140, size: 12, color: '#FFD700', speed: 0.9 },
            { x: 650, y: 200, size: 9, color: '#87CEEB', speed: 1.4 },
            { x: 300, y: 250, size: 11, color: '#DA70D6', speed: 1.0 },
            { x: 520, y: 120, size: 8, color: '#FF91A4', speed: 1.3 },
            { x: 80, y: 300, size: 10, color: '#FFF176', speed: 1.1 }
        ];
        for (let i = 0; i < butterflies.length; i++) {
            const b = butterflies[i];
            const bx = b.x + Math.sin(this.animationTime * b.speed + i) * 40;
            const by = b.y + Math.cos(this.animationTime * b.speed * 0.8 + i * 2) * 25;
            this.drawButterfly(bx, by, b.size, b.color);
        }
    }

    private drawAutumnLeaf(x: number, y: number, size: number, color: string, angle: number): void {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(angle);
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -size);
        this.ctx.quadraticCurveTo(size * 0.85, -size * 0.25, 0, size);
        this.ctx.quadraticCurveTo(-size * 0.85, -size * 0.25, 0, -size);
        this.ctx.fill();
        this.ctx.strokeStyle = 'rgba(141, 110, 99, 0.6)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -size * 0.8);
        this.ctx.lineTo(0, size * 0.7);
        this.ctx.stroke();
        this.ctx.restore();
    }

    private drawAutumnGarden(): void {
        this.drawGrass('#F57C00', false);

        const groundLeaves = [
            { x: 70, y: 530, size: 10, color: '#E65100', angle: 0.4 },
            { x: 180, y: 560, size: 9, color: '#FF9800', angle: -0.6 },
            { x: 320, y: 520, size: 11, color: '#BF360C', angle: 1.1 },
            { x: 480, y: 550, size: 10, color: '#FF6F00', angle: -0.3 },
            { x: 620, y: 535, size: 9, color: '#FFD54F', angle: 0.8 },
            { x: 730, y: 565, size: 10, color: '#E65100', angle: -1.0 },
            { x: 120, y: 420, size: 8, color: '#FF9800', angle: 0.5 },
            { x: 650, y: 400, size: 9, color: '#FF6F00', angle: -0.4 }
        ];
        for (const leaf of groundLeaves) {
            this.drawAutumnLeaf(leaf.x, leaf.y, leaf.size, leaf.color, leaf.angle);
        }

        const fallingLeaves = [
            { x: 130, y: 150, size: 11, color: '#E65100', speed: 1.1 },
            { x: 280, y: 120, size: 10, color: '#FF9800', speed: 0.9 },
            { x: 450, y: 180, size: 12, color: '#BF360C', speed: 1.3 },
            { x: 600, y: 140, size: 9, color: '#FFD54F', speed: 1.0 },
            { x: 720, y: 200, size: 10, color: '#FF6F00', speed: 1.2 },
            { x: 350, y: 250, size: 11, color: '#E65100', speed: 0.8 },
            { x: 90, y: 300, size: 9, color: '#FF9800', speed: 1.4 },
            { x: 540, y: 90, size: 10, color: '#BF360C', speed: 1.1 }
        ];
        for (let i = 0; i < fallingLeaves.length; i++) {
            const leaf = fallingLeaves[i];
            const lx = leaf.x + Math.sin(this.animationTime * leaf.speed + i) * 35;
            const ly = leaf.y + Math.cos(this.animationTime * leaf.speed * 0.7 + i * 2) * 20
                + Math.sin(this.animationTime * 0.5 + i) * 15;
            const spin = this.animationTime * leaf.speed + i;
            this.drawAutumnLeaf(lx, ly, leaf.size, leaf.color, spin);
        }
    }

    private drawLoveLetter(x: number, y: number, width: number, height: number, angle: number): void {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(angle);

        this.ctx.fillStyle = '#FFF8FA';
        this.ctx.fillRect(-width / 2, -height / 2, width, height);
        this.ctx.strokeStyle = '#FF69B4';
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(-width / 2, -height / 2, width, height);

        this.ctx.fillStyle = '#FFE4EC';
        this.ctx.beginPath();
        this.ctx.moveTo(-width / 2, -height / 2);
        this.ctx.lineTo(0, 2);
        this.ctx.lineTo(width / 2, -height / 2);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.strokeStyle = '#FF91A4';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();

        this.drawHeart(-4, height / 2 - 10, 8, '#FF1493');

        this.ctx.fillStyle = '#FF69B4';
        this.ctx.font = 'bold 8px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('♥', 0, 2);

        this.ctx.restore();
    }

    private drawValentineSetting(): void {
        const groundLetters = [
            { x: 90, y: 540, w: 32, h: 22, angle: -0.25 },
            { x: 220, y: 560, w: 28, h: 20, angle: 0.15 },
            { x: 400, y: 530, w: 30, h: 21, angle: -0.1 },
            { x: 560, y: 555, w: 26, h: 18, angle: 0.3 },
            { x: 700, y: 525, w: 32, h: 22, angle: -0.2 },
            { x: 150, y: 400, w: 24, h: 17, angle: 0.2 },
            { x: 640, y: 390, w: 28, h: 19, angle: -0.15 }
        ];
        for (const letter of groundLetters) {
            this.drawLoveLetter(letter.x, letter.y, letter.w, letter.h, letter.angle);
        }

        const heartColors = ['#FF69B4', '#FF1493', '#FFB6C1', '#FF85A2', '#FFC0CB'];
        const floatingHearts = [
            { x: 100, y: 180, size: 12, speed: 1.0 },
            { x: 250, y: 140, size: 10, speed: 1.2 },
            { x: 420, y: 200, size: 14, speed: 0.9 },
            { x: 580, y: 160, size: 11, speed: 1.3 },
            { x: 720, y: 220, size: 10, speed: 1.1 },
            { x: 320, y: 280, size: 13, speed: 1.0 },
            { x: 480, y: 120, size: 9, speed: 1.4 },
            { x: 80, y: 320, size: 11, speed: 1.2 }
        ];
        for (let i = 0; i < floatingHearts.length; i++) {
            const heart = floatingHearts[i];
            const hx = heart.x + Math.sin(this.animationTime * heart.speed + i) * 30;
            const hy = heart.y + Math.cos(this.animationTime * heart.speed * 0.8 + i * 2) * 22;
            this.drawHeart(hx, hy, heart.size, heartColors[i % heartColors.length]);
        }

        const floatingLetters = [
            { x: 180, y: 250, w: 22, h: 15, speed: 0.8 },
            { x: 500, y: 300, w: 20, h: 14, speed: 1.0 },
            { x: 650, y: 130, w: 24, h: 16, speed: 0.9 }
        ];
        for (let i = 0; i < floatingLetters.length; i++) {
            const letter = floatingLetters[i];
            const lx = letter.x + Math.sin(this.animationTime * letter.speed + i * 3) * 25;
            const ly = letter.y + Math.cos(this.animationTime * letter.speed + i) * 18;
            this.drawLoveLetter(lx, ly, letter.w, letter.h, Math.sin(this.animationTime + i) * 0.2);
        }
    }

    private drawMomWriting(x: number, y: number, text: string, fontSize: number, angle: number): void {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(angle);

        const paddingX = 14;
        const paddingY = 10;
        this.ctx.font = `bold ${fontSize}px Arial`;
        const textWidth = this.ctx.measureText(text).width;
        const cardW = textWidth + paddingX * 2;
        const cardH = fontSize + paddingY * 2;

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        this.ctx.strokeStyle = '#EC407A';
        this.ctx.lineWidth = 2.5;
        this.ctx.beginPath();
        this.ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        this.ctx.strokeRect(-cardW / 2, -cardH / 2, cardW, cardH);

        this.ctx.fillStyle = '#C2185B';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(text, 0, 1);

        this.drawHeart(-cardW / 2 + 10, -cardH / 2 + 8, 7, '#FF4081');
        this.drawHeart(cardW / 2 - 14, cardH / 2 - 10, 6, '#F06292');

        this.ctx.restore();
    }

    private drawMothersDaySetting(): void {
        const groundWritings = [
            { x: 100, y: 530, text: 'MOM', size: 22, angle: -0.2 },
            { x: 280, y: 560, text: 'I ♥ MOM', size: 18, angle: 0.15 },
            { x: 450, y: 520, text: 'Best Mom', size: 20, angle: -0.1 },
            { x: 620, y: 550, text: 'Love You Mom', size: 16, angle: 0.25 },
            { x: 740, y: 525, text: 'Thank You Mom', size: 15, angle: -0.15 },
            { x: 180, y: 410, text: 'Super Mom', size: 17, angle: 0.2 },
            { x: 680, y: 390, text: 'MOM', size: 20, angle: -0.25 }
        ];
        for (const writing of groundWritings) {
            this.drawMomWriting(writing.x, writing.y, writing.text, writing.size, writing.angle);
        }

        const heartColors = ['#FF4081', '#F06292', '#EC407A', '#FF80AB', '#F48FB1', '#FF69B4'];
        const floatingHearts = [
            { x: 90, y: 150, size: 13, speed: 1.0 },
            { x: 240, y: 120, size: 11, speed: 1.2 },
            { x: 400, y: 180, size: 15, speed: 0.9 },
            { x: 560, y: 140, size: 12, speed: 1.3 },
            { x: 710, y: 200, size: 11, speed: 1.1 },
            { x: 320, y: 260, size: 14, speed: 1.0 },
            { x: 480, y: 100, size: 10, speed: 1.4 },
            { x: 130, y: 300, size: 12, speed: 1.2 },
            { x: 650, y: 280, size: 13, speed: 0.8 }
        ];
        for (let i = 0; i < floatingHearts.length; i++) {
            const heart = floatingHearts[i];
            const hx = heart.x + Math.sin(this.animationTime * heart.speed + i) * 28;
            const hy = heart.y + Math.cos(this.animationTime * heart.speed * 0.8 + i * 2) * 20;
            this.drawHeart(hx, hy, heart.size, heartColors[i % heartColors.length]);
        }

        const floatingWritings = [
            { x: 170, y: 230, text: 'MOM', size: 20, speed: 0.9 },
            { x: 520, y: 280, text: 'I ♥ MOM', size: 16, speed: 1.1 },
            { x: 360, y: 110, text: 'Best Mom', size: 18, speed: 1.0 },
            { x: 700, y: 150, text: 'Love You Mom', size: 15, speed: 0.8 }
        ];
        for (let i = 0; i < floatingWritings.length; i++) {
            const w = floatingWritings[i];
            const wx = w.x + Math.sin(this.animationTime * w.speed + i * 2) * 22;
            const wy = w.y + Math.cos(this.animationTime * w.speed + i) * 16;
            this.drawMomWriting(wx, wy, w.text, w.size, Math.sin(this.animationTime * 0.5 + i) * 0.15);
        }
    }

    private drawHalloweenGarden(): void {
        this.drawGrass('#E65100', false);

        const groundLeaves = [
            { x: 70, y: 530, size: 10, color: '#FF6F00', angle: 0.4 },
            { x: 180, y: 560, size: 9, color: '#FF9800', angle: -0.6 },
            { x: 320, y: 520, size: 11, color: '#E65100', angle: 1.1 },
            { x: 480, y: 550, size: 10, color: '#FFB74D', angle: -0.3 },
            { x: 620, y: 535, size: 9, color: '#FF8F00', angle: 0.8 },
            { x: 730, y: 565, size: 10, color: '#FF6F00', angle: -1.0 },
            { x: 120, y: 420, size: 8, color: '#FF9800', angle: 0.5 },
            { x: 650, y: 400, size: 9, color: '#E65100', angle: -0.4 }
        ];
        for (const leaf of groundLeaves) {
            this.drawAutumnLeaf(leaf.x, leaf.y, leaf.size, leaf.color, leaf.angle);
        }

        const fallingLeaves = [
            { x: 130, y: 150, size: 11, color: '#E65100', speed: 1.1 },
            { x: 280, y: 120, size: 10, color: '#FF9800', speed: 0.9 },
            { x: 450, y: 180, size: 12, color: '#FF6F00', speed: 1.3 },
            { x: 600, y: 140, size: 9, color: '#FFB74D', speed: 1.0 },
            { x: 720, y: 200, size: 10, color: '#FF8F00', speed: 1.2 },
            { x: 350, y: 250, size: 11, color: '#E65100', speed: 0.8 },
            { x: 90, y: 300, size: 9, color: '#FF9800', speed: 1.4 },
            { x: 540, y: 90, size: 10, color: '#FF6F00', speed: 1.1 }
        ];
        for (let i = 0; i < fallingLeaves.length; i++) {
            const leaf = fallingLeaves[i];
            const lx = leaf.x + Math.sin(this.animationTime * leaf.speed + i) * 35;
            const ly = leaf.y + Math.cos(this.animationTime * leaf.speed * 0.7 + i * 2) * 20
                + Math.sin(this.animationTime * 0.5 + i) * 15;
            const spin = this.animationTime * leaf.speed + i;
            this.drawAutumnLeaf(lx, ly, leaf.size, leaf.color, spin);
        }
    }

    private drawBalloon(x: number, y: number, radius: number, color: string, index: number): void {
        const bobY = y + Math.sin(this.animationTime * 1.5 + index) * 12;
        const bobX = x + Math.cos(this.animationTime * 1.1 + index * 0.7) * 8;

        this.ctx.strokeStyle = 'rgba(80, 80, 80, 0.5)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(bobX, bobY + radius);
        this.ctx.quadraticCurveTo(
            bobX + Math.sin(this.animationTime + index) * 6,
            bobY + radius + 30,
            bobX + Math.sin(this.animationTime * 0.8 + index) * 10,
            bobY + radius + 55
        );
        this.ctx.stroke();

        const balloonGradient = this.ctx.createRadialGradient(
            bobX - radius * 0.3, bobY - radius * 0.3, 0,
            bobX, bobY, radius
        );
        balloonGradient.addColorStop(0, '#FFFFFF');
        balloonGradient.addColorStop(0.3, color);
        balloonGradient.addColorStop(1, color);
        this.ctx.fillStyle = balloonGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(bobX, bobY, radius * 0.85, radius, 0, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(bobX - 3, bobY + radius - 2);
        this.ctx.lineTo(bobX + 3, bobY + radius - 2);
        this.ctx.lineTo(bobX, bobY + radius + 4);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        this.ctx.beginPath();
        this.ctx.ellipse(bobX - radius * 0.25, bobY - radius * 0.35, radius * 0.2, radius * 0.35, -0.4, 0, 2 * Math.PI);
        this.ctx.fill();
    }

    private drawBirthdaySetting(): void {
        const balloonColors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#FF9FF3', '#54A0FF', '#5CD85A', '#FF85A2', '#FFD700'];
        const balloons = [
            { x: 80, y: 120, size: 18, speed: 1.0 },
            { x: 200, y: 90, size: 16, speed: 1.2 },
            { x: 350, y: 140, size: 20, speed: 0.9 },
            { x: 500, y: 100, size: 17, speed: 1.3 },
            { x: 650, y: 130, size: 19, speed: 1.1 },
            { x: 750, y: 160, size: 15, speed: 1.0 },
            { x: 140, y: 280, size: 16, speed: 1.4 },
            { x: 420, y: 250, size: 18, speed: 0.8 },
            { x: 600, y: 220, size: 17, speed: 1.2 },
            { x: 280, y: 350, size: 14, speed: 1.1 },
            { x: 700, y: 320, size: 16, speed: 0.9 }
        ];
        for (let i = 0; i < balloons.length; i++) {
            const b = balloons[i];
            const bx = b.x + Math.sin(this.animationTime * b.speed + i) * 25;
            const by = b.y + Math.cos(this.animationTime * b.speed * 0.8 + i * 2) * 18;
            this.drawBalloon(bx, by, b.size, balloonColors[i % balloonColors.length], i);
        }

        const confettiColors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#FF9FF3', '#54A0FF', '#5CD85A'];
        for (let i = 0; i < 30; i++) {
            const cx = (i * 47 + this.animationTime * 40 + i * 13) % this.canvas.width;
            const cy = (i * 31 + this.animationTime * 25 + i * 7) % (this.canvas.height * 0.7);
            this.ctx.fillStyle = confettiColors[i % confettiColors.length];
            this.ctx.save();
            this.ctx.translate(cx, cy);
            this.ctx.rotate(this.animationTime * 2 + i);
            this.ctx.fillRect(-3, -1.5, 6, 3);
            this.ctx.restore();
        }
    }

    private drawPlayBall(x: number, y: number, radius: number, color: string, index: number): void {
        const bobY = y + Math.sin(this.animationTime * 1.4 + index) * 10;
        const bobX = x + Math.cos(this.animationTime * 1.2 + index * 0.8) * 6;

        const ballGradient = this.ctx.createRadialGradient(
            bobX - radius * 0.3, bobY - radius * 0.3, 0,
            bobX, bobY, radius
        );
        ballGradient.addColorStop(0, '#FFFFFF');
        ballGradient.addColorStop(0.35, color);
        ballGradient.addColorStop(1, color);
        this.ctx.fillStyle = ballGradient;
        this.ctx.beginPath();
        this.ctx.arc(bobX, bobY, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(bobX, bobY, radius, 0.5, Math.PI + 0.5);
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.arc(bobX, bobY, radius, Math.PI + 0.5, 0.5);
        this.ctx.stroke();
    }

    private drawTeddyBear(x: number, y: number, size: number, index: number): void {
        const bobY = y + Math.sin(this.animationTime * 1.1 + index * 1.3) * 8;
        const furColor = index % 2 === 0 ? '#D7A86E' : '#C68C53';
        const snoutColor = '#FFE0B2';

        this.ctx.fillStyle = furColor;
        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.55, bobY - size * 0.75, size * 0.32, 0, 2 * Math.PI);
        this.ctx.arc(x + size * 0.55, bobY - size * 0.75, size * 0.32, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.beginPath();
        this.ctx.ellipse(x, bobY, size * 0.55, size * 0.5, 0, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = snoutColor;
        this.ctx.beginPath();
        this.ctx.ellipse(x, bobY + size * 0.08, size * 0.28, size * 0.22, 0, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = '#333333';
        this.ctx.beginPath();
        this.ctx.arc(x, bobY + size * 0.12, size * 0.06, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.beginPath();
        this.ctx.arc(x - size * 0.18, bobY - size * 0.08, size * 0.07, 0, 2 * Math.PI);
        this.ctx.arc(x + size * 0.18, bobY - size * 0.08, size * 0.07, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = furColor;
        this.ctx.beginPath();
        this.ctx.ellipse(x - size * 0.45, bobY + size * 0.35, size * 0.22, size * 0.3, -0.3, 0, 2 * Math.PI);
        this.ctx.ellipse(x + size * 0.45, bobY + size * 0.35, size * 0.22, size * 0.3, 0.3, 0, 2 * Math.PI);
        this.ctx.fill();

        this.ctx.fillStyle = '#FF69B4';
        this.ctx.beginPath();
        this.ctx.arc(x, bobY + size * 0.55, size * 0.08, 0, 2 * Math.PI);
        this.ctx.fill();
    }

    private drawKidsDayGarden(): void {
        this.drawGrass('#81C784');

        const groundBalls = [
            { x: 80, y: 540, size: 14, color: '#FF5252' },
            { x: 200, y: 560, size: 12, color: '#448AFF' },
            { x: 350, y: 530, size: 15, color: '#FFEB3B' },
            { x: 500, y: 555, size: 13, color: '#66BB6A' },
            { x: 650, y: 535, size: 14, color: '#FF9800' },
            { x: 740, y: 560, size: 12, color: '#AB47BC' },
            { x: 140, y: 420, size: 11, color: '#448AFF' },
            { x: 680, y: 400, size: 13, color: '#FF5252' }
        ];
        for (let i = 0; i < groundBalls.length; i++) {
            const b = groundBalls[i];
            this.drawPlayBall(b.x, b.y, b.size, b.color, i + 20);
        }

        const groundBears = [
            { x: 110, y: 480, size: 22 },
            { x: 420, y: 500, size: 26 },
            { x: 620, y: 470, size: 24 },
            { x: 280, y: 390, size: 20 },
            { x: 720, y: 360, size: 22 }
        ];
        for (let i = 0; i < groundBears.length; i++) {
            const bear = groundBears[i];
            this.drawTeddyBear(bear.x, bear.y, bear.size, i + 10);
        }

        const floatingBalls = [
            { x: 150, y: 160, size: 16, color: '#FF5252', speed: 1.1 },
            { x: 320, y: 120, size: 14, color: '#448AFF', speed: 0.9 },
            { x: 480, y: 180, size: 17, color: '#FFEB3B', speed: 1.2 },
            { x: 640, y: 140, size: 15, color: '#66BB6A', speed: 1.0 },
            { x: 750, y: 200, size: 14, color: '#AB47BC', speed: 1.3 },
            { x: 260, y: 260, size: 16, color: '#FF9800', speed: 0.8 }
        ];
        for (let i = 0; i < floatingBalls.length; i++) {
            const b = floatingBalls[i];
            const bx = b.x + Math.sin(this.animationTime * b.speed + i) * 30;
            const by = b.y + Math.cos(this.animationTime * b.speed * 0.8 + i * 2) * 20;
            this.drawPlayBall(bx, by, b.size, b.color, i);
        }

        const floatingBears = [
            { x: 200, y: 240, size: 20, speed: 1.0 },
            { x: 550, y: 280, size: 22, speed: 1.2 },
            { x: 380, y: 100, size: 18, speed: 0.9 },
            { x: 700, y: 130, size: 20, speed: 1.1 }
        ];
        for (let i = 0; i < floatingBears.length; i++) {
            const bear = floatingBears[i];
            const bx = bear.x + Math.sin(this.animationTime * bear.speed + i * 2) * 25;
            const by = bear.y + Math.cos(this.animationTime * bear.speed + i) * 18;
            this.drawTeddyBear(bx, by, bear.size, i + 5);
        }
    }
    
    private drawHungerBar(): void {
        const barWidth = 200;
        const barHeight = 20;
        const x = this.canvas.width - barWidth - 20;
        const y = 20;
        
        // Background bar
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(x, y, barWidth, barHeight);
        
        // Hunger progress
        const hungerPercent = this.rabbit.getHungerPercentage();
        const fillWidth = barWidth * hungerPercent;
        
        // Color changes from green to red as hunger increases
        let barColor;
        if (hungerPercent < 0.4) {
            barColor = '#00ff00'; // Green
        } else if (hungerPercent < 0.7) {
            barColor = '#ffff00'; // Yellow
        } else if (hungerPercent < 0.9) {
            barColor = '#ff8800'; // Orange
        } else {
            barColor = '#ff0000'; // Red
        }
        
        this.ctx.fillStyle = barColor;
        this.ctx.fillRect(x, y, fillWidth, barHeight);
        
        // Border
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, barWidth, barHeight);
        
        // Label
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.textAlign = 'right';
        this.ctx.fillText('🍽️ Hunger', x - 10, y + 15);
        
        // Warning text when very hungry
        if (hungerPercent > 0.8) {
            this.ctx.fillStyle = '#ff0000';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            const warningText = hungerPercent > 0.95 ? 'STARVING! 💀' : 'HUNGRY! 🍽️';
            this.ctx.fillText(warningText, x + barWidth / 2, y + 35);
        }
    }
    
    private goHome(): void {
        this.returnToNameSelection();
    }

    private restartCurrentGame(): void {
        this.gameOver = false;
        this.gameWon = false;
        this.paused = false;
        this.initializeGame();
        this.rabbit.setRabbitColor(this.rabbitColorTheme);
    }

    private returnToNameSelection(): void {
        this.gameOver = false;
        this.gameWon = false;
        this.gameStarted = false;
        this.paused = false;
        this.selectedNameIndex = 0;
        this.rabbitName = '';
        this.score = 0;
        this.updateScore();
        this.updateButtonsVisibility();
        this.updateStopButtonLabel();
    }

    private updateStopButtonLabel(): void {
        const stopGameBtn = document.getElementById('stopGameBtn');
        if (stopGameBtn) {
            stopGameBtn.innerHTML = this.paused ? 'Resume<br>game' : 'Stop<br>game';
        }
    }

    private updateNameSelection(): void {
        // Handle navigation through name list (using just pressed keys)
        if (this.inputHandler.isUpJustPressed() || this.inputHandler.isLeftJustPressed()) {
            this.selectedNameIndex = (this.selectedNameIndex - 1 + this.rabbitNames.length) % this.rabbitNames.length;
        }
        if (this.inputHandler.isDownJustPressed() || this.inputHandler.isRightJustPressed()) {
            this.selectedNameIndex = (this.selectedNameIndex + 1) % this.rabbitNames.length;
        }
        
        // Confirm selection and start game
        if (this.inputHandler.isKeyJustPressed('Space') || this.inputHandler.isKeyJustPressed('Enter')) {
            this.rabbitName = this.rabbitNames[this.selectedNameIndex];
            
            // Determine rabbit color based on name group
            const lightPinkNames = ['Eliška', 'Maya', 'Janka', 'Emilia', 'Eva', 'Lena'];
            const lightBlueNames = ['Peter', 'Luca', 'Samuel', 'Max', 'Oli'];
            this.rabbitColorTheme = lightBlueNames.includes(this.rabbitName) ? 'blue' : 'pink';
            
            this.gameStarted = true;
            this.initializeGame();
            this.rabbit.setRabbitColor(this.rabbitColorTheme);
            this.updateButtonsVisibility();
        }
    }

    private drawNameSelectionScreen(): void {
        // Determine if selected name is from blue group
        const lightBlueNames = ['Peter', 'Luca', 'Samuel', 'Max', 'Oli'];
        const selectedName = this.rabbitNames[this.selectedNameIndex];
        const isBlueGroup = lightBlueNames.includes(selectedName);
        
        // Draw background based on theme and selected name group
        if (this.currentTheme === 'kawaii') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            
            if (isBlueGroup) {
                // Light blue gradient for blue name group
                gradient.addColorStop(0, '#4169E1'); // Royal blue (top)
                gradient.addColorStop(0.5, '#87CEEB'); // Sky blue
                gradient.addColorStop(1, '#B0E0E6'); // Powder blue (bottom)
            } else {
                // Pink gradient for pink name group - dark pink at top, light pink at bottom
                gradient.addColorStop(0, '#C2185B'); // Dark pink (top)
                gradient.addColorStop(0.5, '#E91E63'); // Medium pink
                gradient.addColorStop(1, '#FFC0CB'); // Light pink (bottom)
            }
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'princess') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            if (isBlueGroup) {
                gradient.addColorStop(0, '#4B0082'); // Indigo (top)
                gradient.addColorStop(0.4, '#8A2BE2'); // Blue violet
                gradient.addColorStop(0.7, '#DDA0DD'); // Plum
                gradient.addColorStop(1, '#E6E6FA'); // Lavender (bottom)
            } else {
                gradient.addColorStop(0, '#9370DB'); // Medium purple (top)
                gradient.addColorStop(0.4, '#FFB6C1'); // Light pink
                gradient.addColorStop(0.7, '#FFD700'); // Gold
                gradient.addColorStop(1, '#FFF8DC'); // Cornsilk (bottom)
            }
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'summer') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(0.18, '#4FC3F7');
            gradient.addColorStop(0.26, '#0288D1');
            gradient.addColorStop(0.3, '#E8C872');
            gradient.addColorStop(1, '#EDC9AF');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'spring') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#B3E5FC');
            gradient.addColorStop(0.25, '#E8F5E9');
            gradient.addColorStop(0.55, '#DCEDC8');
            gradient.addColorStop(1, '#C5E1A5');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'autumn') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#FFF3E0');
            gradient.addColorStop(0.25, '#FFE0B2');
            gradient.addColorStop(0.55, '#FFB74D');
            gradient.addColorStop(1, '#FF9800');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'valentine') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#FFB6C1');
            gradient.addColorStop(0.35, '#FFC0CB');
            gradient.addColorStop(0.65, '#FFE4EC');
            gradient.addColorStop(1, '#FFF0F5');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'halloween') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#4A148C');
            gradient.addColorStop(0.2, '#6A1B9A');
            gradient.addColorStop(0.45, '#FF8F00');
            gradient.addColorStop(1, '#E65100');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'birthday') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#FF6B6B');
            gradient.addColorStop(0.2, '#FFE66D');
            gradient.addColorStop(0.4, '#4ECDC4');
            gradient.addColorStop(0.6, '#FF9FF3');
            gradient.addColorStop(0.8, '#54A0FF');
            gradient.addColorStop(1, '#5CD85A');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'kidsday') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#81D4FA');
            gradient.addColorStop(0.3, '#B3E5FC');
            gradient.addColorStop(0.55, '#C8E6C9');
            gradient.addColorStop(1, '#A5D6A7');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else if (this.currentTheme === 'mothersday') {
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#F48FB1');
            gradient.addColorStop(0.3, '#F06292');
            gradient.addColorStop(0.6, '#F8BBD9');
            gradient.addColorStop(1, '#FCE4EC');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        } else {
            // Christmas gradient background - same for all name groups
            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, '#B0E0E6'); // Light blue (top)
            gradient.addColorStop(0.5, '#FFB6C1'); // Light red (middle)
            gradient.addColorStop(1, '#90EE90'); // Light green (bottom)
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
        
        // Draw decorations based on theme
        if (this.currentTheme === 'kawaii') {
            // Draw floating hearts for kawaii theme
            for (let i = 0; i < 12; i++) {
                const x = 100 + (i * 60) + Math.sin(this.animationTime * 1.5 + i) * 30;
                const y = 120 + Math.cos(this.animationTime * 1.2 + i * 0.5) * 40;
                this.drawHeart(x, y, 10);
            }
        } else if (this.currentTheme === 'princess') {
            // Draw floating crowns and sparkles for princess theme
            for (let i = 0; i < 12; i++) {
                const x = 100 + (i * 60) + Math.sin(this.animationTime * 1.5 + i) * 30;
                const y = 120 + Math.cos(this.animationTime * 1.2 + i * 0.5) * 40;
                if (i % 2 === 0) {
                    this.drawMiniCrown(x, y, 12);
                } else {
                    this.drawStar(x, y, 8, '#FFD700');
                }
            }
        } else if (this.currentTheme === 'summer') {
            for (let i = 0; i < 10; i++) {
                const x = 100 + (i * 70) + Math.sin(this.animationTime * 1.2 + i) * 25;
                const y = 100 + Math.cos(this.animationTime + i * 0.6) * 35;
                this.drawSun(x, y, 10 + (i % 3) * 2);
            }
        } else if (this.currentTheme === 'spring') {
            const flowerColors = ['#FF69B4', '#FFD700', '#DA70D6', '#FFB6C1', '#FFFFFF', '#FF91A4'];
            for (let i = 0; i < 14; i++) {
                const x = 80 + (i * 55) + Math.sin(this.animationTime * 1.3 + i) * 30;
                const y = 110 + Math.cos(this.animationTime * 1.1 + i * 0.5) * 45;
                this.drawFlower(x, y, flowerColors[i % flowerColors.length]);
            }
            const butterflyColors = ['#FF69B4', '#FFD700', '#87CEEB', '#DA70D6', '#FF91A4'];
            for (let i = 0; i < 8; i++) {
                const x = 120 + (i * 85) + Math.sin(this.animationTime * 1.5 + i * 2) * 35;
                const y = 160 + Math.cos(this.animationTime * 1.2 + i) * 30;
                this.drawButterfly(x, y, 9 + (i % 3), butterflyColors[i % butterflyColors.length]);
            }
        } else if (this.currentTheme === 'autumn') {
            const leafColors = ['#E65100', '#FF9800', '#BF360C', '#FF6F00', '#FFD54F'];
            for (let i = 0; i < 16; i++) {
                const x = 70 + (i * 48) + Math.sin(this.animationTime * 1.2 + i) * 30;
                const y = 100 + Math.cos(this.animationTime * 1.0 + i * 0.6) * 50
                    + Math.sin(this.animationTime * 0.4 + i) * 20;
                this.drawAutumnLeaf(
                    x, y, 8 + (i % 4),
                    leafColors[i % leafColors.length],
                    this.animationTime * 0.8 + i
                );
            }
        } else if (this.currentTheme === 'valentine') {
            const heartColors = ['#FF69B4', '#FF1493', '#FFB6C1', '#FF85A2', '#FFC0CB'];
            for (let i = 0; i < 14; i++) {
                const x = 80 + (i * 52) + Math.sin(this.animationTime * 1.3 + i) * 28;
                const y = 110 + Math.cos(this.animationTime * 1.1 + i * 0.5) * 42;
                this.drawHeart(x, y, 9 + (i % 4), heartColors[i % heartColors.length]);
            }
            for (let i = 0; i < 6; i++) {
                const x = 120 + (i * 110) + Math.sin(this.animationTime + i * 2) * 20;
                const y = 180 + Math.cos(this.animationTime * 0.9 + i) * 35;
                this.drawLoveLetter(x, y, 24 + (i % 2) * 4, 16 + (i % 2) * 2, Math.sin(this.animationTime * 0.5 + i) * 0.25);
            }
        } else if (this.currentTheme === 'halloween') {
            const leafColors = ['#E65100', '#FF9800', '#FF6F00', '#FFB74D', '#FF8F00'];
            for (let i = 0; i < 16; i++) {
                const x = 70 + (i * 48) + Math.sin(this.animationTime * 1.2 + i) * 30;
                const y = 100 + Math.cos(this.animationTime * 1.0 + i * 0.6) * 50
                    + Math.sin(this.animationTime * 0.4 + i) * 20;
                this.drawAutumnLeaf(
                    x, y, 8 + (i % 4),
                    leafColors[i % leafColors.length],
                    this.animationTime * 0.8 + i
                );
            }
        } else if (this.currentTheme === 'birthday') {
            const balloonColors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#FF9FF3', '#54A0FF', '#5CD85A', '#FF85A2', '#FFD700'];
            for (let i = 0; i < 14; i++) {
                const x = 70 + (i * 52) + Math.sin(this.animationTime * 1.2 + i) * 28;
                const y = 100 + Math.cos(this.animationTime * 1.0 + i * 0.5) * 45;
                this.drawBalloon(x, y, 14 + (i % 3) * 3, balloonColors[i % balloonColors.length], i);
            }
        } else if (this.currentTheme === 'kidsday') {
            const ballColors = ['#FF5252', '#448AFF', '#FFEB3B', '#66BB6A', '#FF9800', '#AB47BC'];
            for (let i = 0; i < 10; i++) {
                const x = 90 + (i * 68) + Math.sin(this.animationTime * 1.3 + i) * 25;
                const y = 110 + Math.cos(this.animationTime * 1.1 + i * 0.6) * 40;
                this.drawPlayBall(x, y, 12 + (i % 3) * 2, ballColors[i % ballColors.length], i);
            }
            for (let i = 0; i < 8; i++) {
                const x = 120 + (i * 85) + Math.sin(this.animationTime * 0.9 + i * 2) * 30;
                const y = 200 + Math.cos(this.animationTime * 1.0 + i) * 35;
                this.drawTeddyBear(x, y, 16 + (i % 2) * 4, i);
            }
        } else if (this.currentTheme === 'mothersday') {
            const heartColors = ['#FF4081', '#F06292', '#EC407A', '#FF80AB', '#F48FB1', '#FF69B4'];
            for (let i = 0; i < 14; i++) {
                const x = 80 + (i * 52) + Math.sin(this.animationTime * 1.3 + i) * 28;
                const y = 110 + Math.cos(this.animationTime * 1.1 + i * 0.5) * 42;
                this.drawHeart(x, y, 9 + (i % 4), heartColors[i % heartColors.length]);
            }
            const momTexts = ['MOM', 'I ♥ MOM', 'Best Mom', 'Love You Mom', 'Thank You Mom'];
            for (let i = 0; i < 8; i++) {
                const x = 100 + (i * 85) + Math.sin(this.animationTime * 1.0 + i * 2) * 30;
                const y = 200 + Math.cos(this.animationTime * 0.9 + i) * 35;
                this.drawMomWriting(x, y, momTexts[i % momTexts.length], 16 + (i % 2) * 4, Math.sin(this.animationTime * 0.4 + i) * 0.2);
            }
        } else {
            // Draw floating snowflakes for christmas theme
            for (let i = 0; i < 12; i++) {
                const x = 100 + (i * 60) + Math.sin(this.animationTime * 1.5 + i) * 30;
                const y = 120 + Math.cos(this.animationTime * 1.2 + i * 0.5) * 40;
                this.drawSnowflake(x, y, 8);
            }
        }
        
        // Game Title
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.strokeStyle = '#FFD700';
        this.ctx.lineWidth = 3;
        this.ctx.strokeText('Choose your rabbit name', this.canvas.width / 2, 80);
        this.ctx.fillText('Choose your rabbit name', this.canvas.width / 2, 80);
        
        // Name selection
        const startY = 200;
        const nameSpacing = 35;
        
        // Define name color groups (reuse from top of function)
        const lightPinkNames = ['Eliška', 'Maya', 'Janka', 'Emilia', 'Eva', 'Lena'];
        
        for (let i = 0; i < this.rabbitNames.length; i++) {
            const y = startY + (i * nameSpacing);
            const isSelected = i === this.selectedNameIndex;
            const isLightPinkName = lightPinkNames.includes(this.rabbitNames[i]);
            const isLightBlueName = lightBlueNames.includes(this.rabbitNames[i]);
            
            // Selection background
            if (isSelected) {
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                this.ctx.fillRect(this.canvas.width / 2 - 120, y - 20, 240, 30);
                
                // Selection arrow - match the name color
                if (isLightPinkName) {
                    this.ctx.fillStyle = '#FFB6C1'; // Light pink
                } else if (isLightBlueName) {
                    this.ctx.fillStyle = '#B0E0E6'; // Lighter blue
                } else {
                    this.ctx.fillStyle = '#ff69b4'; // Default pink
                }
                this.ctx.font = 'bold 24px Arial';
                this.ctx.fillText('▶', this.canvas.width / 2 - 150, y);
                this.ctx.fillText('◀', this.canvas.width / 2 + 150, y);
            }
            
            // Name text - light pink for Eliška, Maya, Janka, Emilia, Eva, Lena when selected
            // Light blue for Peter, Luca, Samuel, Max, Oli when selected
            // All names are white when not selected
            
            if (isSelected) {
                this.ctx.font = 'bold 24px Arial';
                if (isLightPinkName) {
                    // Light pink names turn light pink when selected
                    this.ctx.fillStyle = '#FFB6C1'; // Light pink
                    this.ctx.strokeStyle = '#FF69B4';
                } else if (isLightBlueName) {
                    // Light blue names turn lighter blue when selected
                    this.ctx.fillStyle = '#B0E0E6'; // Lighter blue (powder blue)
                    this.ctx.strokeStyle = '#87CEEB'; // Sky blue stroke
                }
                this.ctx.lineWidth = 2;
                this.ctx.strokeText(this.rabbitNames[i], this.canvas.width / 2, y);
            } else {
                // All names are white when not selected
                this.ctx.fillStyle = '#ffffff';
                this.ctx.font = '20px Arial';
            }
            
            this.ctx.fillText(this.rabbitNames[i], this.canvas.width / 2, y);
        }
        
        // Instructions (moved lower to avoid overlapping with last name)
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 16px Arial';
        this.ctx.fillText('Use ARROW KEYS or WASD to choose • Press SPACE to start! ✨', this.canvas.width / 2, this.canvas.height - 36);
        this.ctx.font = '14px Arial';
        this.ctx.fillText('Don\'t eat rotten food or food with bugs! 🐛', this.canvas.width / 2, this.canvas.height - 14);
        
        // Bunny preview — show full outfit for the selected name
        const previewX = this.canvas.width / 2 + 200;
        const previewY = 300;
        const savedX = this.rabbit.position.x;
        const savedY = this.rabbit.position.y;
        const savedColor = this.rabbit.rabbitColor;
        const previewColor = isBlueGroup ? 'blue' : 'pink';

        this.rabbit.position = new Vector2D(previewX, previewY);
        this.rabbit.setRabbitColor(previewColor);
        this.rabbit.render(this.ctx, this.currentTheme);
        this.rabbit.position = new Vector2D(savedX, savedY);
        this.rabbit.setRabbitColor(savedColor);
    }
    
    private getCurrentSeason(): 'spring' | 'summer' | 'autumn' | 'winter' {
        const month = new Date().getMonth();
        if (month >= 2 && month <= 4) return 'spring';
        if (month >= 5 && month <= 7) return 'summer';
        if (month >= 8 && month <= 10) return 'autumn';
        return 'winter';
    }

    private getHiddenSeasonalThemes(season: 'spring' | 'summer' | 'autumn' | 'winter'): Array<'spring' | 'summer' | 'autumn' | 'christmas'> {
        switch (season) {
            case 'spring':
                return ['summer', 'autumn', 'christmas'];
            case 'summer':
                return ['spring', 'autumn', 'christmas'];
            case 'autumn':
                return ['summer', 'spring', 'christmas'];
            case 'winter':
                return ['summer', 'spring', 'autumn'];
        }
    }

    private updateSeasonalThemeVisibility(): void {
        const hiddenThemes = this.getHiddenSeasonalThemes(this.getCurrentSeason());
        const isFebruary = new Date().getMonth() === 1;
        const isMay = new Date().getMonth() === 4;
        const isJune = new Date().getMonth() === 5;
        const isOctober = new Date().getMonth() === 9;
        const isBirthday = this.isBirthdayToday();

        for (const option of Array.from(this.themeSelector.options)) {
            const value = option.value as GameTheme;
            if (value === 'spring' || value === 'summer' || value === 'autumn' || value === 'christmas') {
                option.hidden = hiddenThemes.includes(value);
            } else if (value === 'valentine') {
                option.hidden = !isFebruary;
            } else if (value === 'halloween') {
                option.hidden = !isOctober;
            } else if (value === 'birthday') {
                option.hidden = !isBirthday;
            } else if (value === 'kidsday') {
                option.hidden = !isJune;
            } else if (value === 'mothersday') {
                option.hidden = !isMay;
            }
        }

        const currentIsHiddenSeasonal = hiddenThemes.includes(this.currentTheme as 'spring' | 'summer' | 'autumn' | 'christmas');
        const currentIsHiddenValentine = this.currentTheme === 'valentine' && !isFebruary;
        const currentIsHiddenHalloween = this.currentTheme === 'halloween' && !isOctober;
        const currentIsHiddenBirthday = this.currentTheme === 'birthday' && !isBirthday;
        const currentIsHiddenKidsDay = this.currentTheme === 'kidsday' && !isJune;
        const currentIsHiddenMothersDay = this.currentTheme === 'mothersday' && !isMay;
        if (currentIsHiddenSeasonal || currentIsHiddenValentine || currentIsHiddenHalloween || currentIsHiddenBirthday || currentIsHiddenKidsDay || currentIsHiddenMothersDay) {
            this.currentTheme = 'kawaii';
            this.themeSelector.value = 'kawaii';
        }
    }

    private loadBirthday(): string | null {
        return localStorage.getItem(Game.BIRTHDAY_STORAGE_KEY);
    }

    private getMaxBirthdayDate(): Date {
        const max = new Date();
        max.setFullYear(max.getFullYear() - 1, 11, 31);
        max.setHours(23, 59, 59, 999);
        return max;
    }

    private clampBirthdayForInput(value: string): string {
        const max = this.getMaxBirthdayDate();
        const selected = new Date(value + 'T12:00:00');
        if (selected <= max) return value;

        const parts = value.split('-');
        if (parts.length !== 3) return value;
        const clamped = `${max.getFullYear()}-${parts[1]}-${parts[2]}`;
        const clampedDate = new Date(clamped + 'T12:00:00');
        return clampedDate <= max ? clamped : this.formatDateForInput(max);
    }

    private saveBirthday(value: string): void {
        if (value) {
            const selected = new Date(value + 'T12:00:00');
            if (selected > this.getMaxBirthdayDate()) {
                this.birthdayInput.value = this.loadBirthday() ? this.clampBirthdayForInput(this.loadBirthday()!) : '';
                return;
            }
            localStorage.setItem(Game.BIRTHDAY_STORAGE_KEY, value);
        } else {
            localStorage.removeItem(Game.BIRTHDAY_STORAGE_KEY);
        }
        this.updateSeasonalThemeVisibility();
    }

    private formatDateForInput(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private isBirthdayToday(): boolean {
        const saved = this.loadBirthday();
        if (!saved) return false;
        const parts = saved.split('-');
        if (parts.length !== 3) return false;
        const month = parseInt(parts[1], 10);
        const day = parseInt(parts[2], 10);
        if (Number.isNaN(month) || Number.isNaN(day)) return false;
        const today = new Date();
        return today.getMonth() + 1 === month && today.getDate() === day;
    }

    private updateBirthdayHint(): void {
        const hint = document.getElementById('birthdayHint');
        if (!hint) return;
        if (!this.birthdayInput.value) {
            hint.textContent = 'Enter your birthday to unlock the birthday theme on your special day! 🎉';
        } else if (this.isBirthdayToday()) {
            hint.textContent = '🎉 Happy Birthday! The birthday theme is unlocked today! 🎂';
        } else {
            hint.textContent = 'Birthday saved! The birthday theme unlocks on your special day. 🎈';
        }
    }

    private updateThemeTexts(): void {
        const moveText = document.getElementById('moveText');
        const scoreText = document.getElementById('scoreText');
        const actionText = document.getElementById('actionText');
        const goalText = document.getElementById('goalText');
        const gameTitle = document.getElementById('gameTitle');
        
        if (this.currentTheme === 'christmas') {
            if (moveText) moveText.textContent = '❄️ Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '🎄 Christmas Carrots: <span id="score">0</span> 🎄';
            if (actionText) actionText.textContent = '🥕 Walk near carrots to eat them!';
            if (goalText) goalText.textContent = '🎅 Find all magical carrots!';
            if (gameTitle) gameTitle.textContent = 'rabbit-garden';
            document.title = 'rabbit-garden';
        } else if (this.currentTheme === 'princess') {
            if (moveText) moveText.textContent = '👑 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '💎 Royal Carrots: <span id="score">0</span> 💎';
            if (actionText) actionText.textContent = '🥕 Walk near carrots to eat them!';
            if (goalText) goalText.textContent = '✨ Find all magical carrots!';
            if (gameTitle) gameTitle.textContent = 'Princess Rabbit Garden';
            document.title = 'Princess Rabbit Garden';
        } else if (this.currentTheme === 'summer') {
            if (moveText) moveText.textContent = '🏖️ Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '☀️ Beach Carrots: <span id="score">0</span> 🌊';
            if (actionText) actionText.textContent = '🥕 Walk near carrots on the sand!';
            if (goalText) goalText.textContent = '🌴 Find all beach carrots!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Summer';
            document.title = 'Hoppy Summer';
        } else if (this.currentTheme === 'spring') {
            if (moveText) moveText.textContent = '🌸 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '🦋 Garden Carrots: <span id="score">0</span> 🌷';
            if (actionText) actionText.textContent = '🥕 Walk near carrots in the garden!';
            if (goalText) goalText.textContent = '🌼 Find all spring carrots!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Spring';
            document.title = 'Hoppy Spring';
        } else if (this.currentTheme === 'autumn') {
            if (moveText) moveText.textContent = '🍂 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '🍁 Autumn Carrots: <span id="score">0</span> 🎃';
            if (actionText) actionText.textContent = '🥕 Walk near carrots in the autumn leaves!';
            if (goalText) goalText.textContent = '🌰 Find all autumn carrots!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Autumn';
            document.title = 'Hoppy Autumn';
        } else if (this.currentTheme === 'valentine') {
            if (moveText) moveText.textContent = '💕 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '💌 Love Carrots: <span id="score">0</span> 💗';
            if (actionText) actionText.textContent = '🥕 Walk near carrots among the hearts!';
            if (goalText) goalText.textContent = '💝 Find all valentine carrots!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Valentine';
            document.title = 'Hoppy Valentine';
        } else if (this.currentTheme === 'halloween') {
            if (moveText) moveText.textContent = '🎃 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '👻 Pumpkins Found: <span id="score">0</span> 🦇';
            if (actionText) actionText.textContent = '🎃 Walk near pumpkins to collect them!';
            if (goalText) goalText.textContent = '🕸️ Find all halloween pumpkins!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Halloween';
            document.title = 'Hoppy Halloween';
        } else if (this.currentTheme === 'birthday') {
            if (moveText) moveText.textContent = '🎈 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '🎂 Cakes Found: <span id="score">0</span> 🎉';
            if (actionText) actionText.textContent = '🎂 Walk near birthday cakes to eat them!';
            if (goalText) goalText.textContent = '🎁 Find all birthday cakes!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Birthday';
            document.title = 'Hoppy Birthday';
        } else if (this.currentTheme === 'kidsday') {
            if (moveText) moveText.textContent = '🧸 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '🍪 Cookies Found: <span id="score">0</span> ⚽';
            if (actionText) actionText.textContent = '🍪 Walk near cookies to eat them!';
            if (goalText) goalText.textContent = '🎈 Find all the cookies in the garden!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Kids Day';
            document.title = 'Hoppy Kids Day';
        } else if (this.currentTheme === 'mothersday') {
            if (moveText) moveText.textContent = '💐 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '💗 Heart Cakes: <span id="score">0</span> 🌸';
            if (actionText) actionText.textContent = '💗 Walk near heart cakes for Mom!';
            if (goalText) goalText.textContent = '💝 Find all the heart cakes for Mom!';
            if (gameTitle) gameTitle.textContent = 'Hoppy Mother\'s Day';
            document.title = 'Hoppy Mother\'s Day';
        } else {
            if (moveText) moveText.textContent = '🌿 Move with WASD Keys';
            if (scoreText) scoreText.innerHTML = '⭐ Carrots Eaten: <span id="score">0</span> ⭐';
            if (actionText) actionText.textContent = '🥕 Walk near carrots to eat them!';
            if (goalText) goalText.textContent = '🌱 Find all fresh carrots!';
            if (gameTitle) gameTitle.textContent = 'rabbit-garden';
            document.title = 'rabbit-garden';
        }

        const dangerText = document.getElementById('dangerText');
        if (dangerText) {
            dangerText.textContent = this.getDangerInstruction();
        }
        
        // Update score element reference
        const scoreEl = document.getElementById('score');
        if (scoreEl) {
            this.scoreElement = scoreEl;
            this.updateScore();
        }
    }
    
    private spawnWindGust(): void {
        const direction: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
        const width = 85 + Math.random() * 35;
        const height = 100 + Math.random() * 35;
        const y = Math.max(50, Math.min(this.canvas.height - height - 50, this.rabbit.position.y - height / 2));
        const x = direction === 1 ? -width * 0.6 : this.canvas.width - width * 0.4;

        this.windGusts.push({
            x,
            y,
            width,
            height,
            direction,
            speed: 150 + Math.random() * 50
        });
    }

    private isRabbitInGust(gust: { x: number; y: number; width: number; height: number }): boolean {
        const rx = this.rabbit.position.x;
        const ry = this.rabbit.position.y;
        return rx >= gust.x && rx <= gust.x + gust.width &&
               ry >= gust.y && ry <= gust.y + gust.height;
    }

    private updateWindGusts(deltaTime: number): void {
        if (this.currentDifficulty !== 'extrahard') {
            this.windGusts = [];
            return;
        }

        this.windSpawnTimer -= deltaTime;
        if (this.windSpawnTimer <= 0 && this.windGusts.length < 6) {
            this.spawnWindGust();
            this.windSpawnTimer = 0.04 + Math.random() * 0.08;
        }

        for (const gust of this.windGusts) {
            gust.x += gust.direction * gust.speed * deltaTime;
        }

        this.windGusts = this.windGusts.filter(gust => {
            if (gust.direction === 1) {
                return gust.x < this.canvas.width;
            }
            return gust.x + gust.width > 0;
        });
    }

    private applyWind(deltaTime: number): void {
        if (this.currentDifficulty !== 'extrahard' || this.rabbit.isDead) return;

        const pushStrength = 58;
        for (const gust of this.windGusts) {
            if (this.isRabbitInGust(gust)) {
                this.rabbit.position.x += gust.direction * pushStrength * deltaTime;
            }
        }

        const half = this.rabbit.size / 2;
        this.rabbit.position.x = Math.max(half, Math.min(this.canvas.width - half, this.rabbit.position.x));
    }

    private getWindGustFade(gust: { x: number; y: number; width: number; height: number; direction: 1 | -1 }): number {
        const visibleLeft = Math.max(gust.x, 0);
        const visibleRight = Math.min(gust.x + gust.width, this.canvas.width);
        const visibleWidth = Math.max(0, visibleRight - visibleLeft);
        if (visibleWidth <= 0) return 0;

        const enterFade = Math.min(1, visibleWidth / (gust.width * 0.35));
        const exitFade = gust.direction === 1
            ? Math.min(1, (this.canvas.width - gust.x) / (gust.width * 0.5))
            : Math.min(1, (gust.x + gust.width) / (gust.width * 0.5));

        return Math.min(enterFade, exitFade);
    }

    private drawWindEffect(): void {
        if (this.windGusts.length === 0) return;

        for (const gust of this.windGusts) {
            const dir = gust.direction;
            const fade = this.getWindGustFade(gust);
            if (fade <= 0) continue;

            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.rect(gust.x, gust.y, gust.width, gust.height);
            this.ctx.clip();

            this.ctx.fillStyle = `rgba(255, 255, 255, ${0.1 * fade})`;
            this.ctx.fillRect(gust.x, gust.y, gust.width, gust.height);

            this.ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * fade})`;
            this.ctx.lineWidth = 2.5;
            this.ctx.lineCap = 'round';

            for (let i = 0; i < 14; i++) {
                const baseY = gust.y + 10 + (i / 14) * (gust.height - 20);
                const length = 28 + (i % 4) * 8;
                const mod = gust.width + length * 2;
                const phase = ((this.animationTime * 280 + i * 41) % mod + mod) % mod;
                const localX = dir === 1 ? phase - length : gust.width - phase - length;
                const x = gust.x + localX;

                this.ctx.beginPath();
                this.ctx.moveTo(x, baseY);
                this.ctx.lineTo(x + length * dir, baseY);
                this.ctx.stroke();
            }

            this.ctx.restore();
        }
    }

    private drawWindySnowflakes(): void {
        this.ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 30; i++) {
            const x = (i * 43 + Math.sin(this.animationTime * 1.8 + i) * 30) % this.canvas.width;
            const y = (i * 27 + this.animationTime * 70 + i * 11) % (this.canvas.height + 15);
            this.drawSnowflake(x, y, 3 + (i % 3));
        }

        for (const gust of this.windGusts) {
            const dir = gust.direction;
            const fade = this.getWindGustFade(gust);
            if (fade <= 0) continue;
            for (let i = 0; i < 8; i++) {
                const length = 2 + (i % 2);
                const mod = gust.width;
                const phase = ((this.animationTime * 120 + i * 25) % mod + mod) % mod;
                const localX = dir === 1 ? phase : gust.width - phase;
                const x = gust.x + localX;
                this.ctx.globalAlpha = fade;
                this.drawSnowflake(x, gust.y + (i * 15 + this.animationTime * 35) % gust.height, length);
            }
            this.ctx.globalAlpha = 1;
        }
    }

    private drawWindIndicator(): void {
        const activeGust = this.windGusts.find(gust => this.isRabbitInGust(gust));
        if (!activeGust) return;

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.font = 'bold 14px Arial';
        this.ctx.textAlign = 'left';
        const arrow = activeGust.direction > 0 ? '→' : '←';
        this.ctx.fillText(`🌬️ Wind ${arrow}`, 16, this.canvas.height - 16);
    }

    private drawSnowflakes(): void {
        // Draw simple falling snowflakes
        this.ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 20; i++) {
            const x = (i * 40 + Math.sin(this.animationTime + i) * 30) % this.canvas.width;
            const y = (i * 30 + this.animationTime * 50 + i * 10) % this.canvas.height;
            this.drawSnowflake(x, y, 4);
        }
    }
    
    private drawSnowflake(x: number, y: number, size: number): void {
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        
        // Simple 6-pointed snowflake
        for (let i = 0; i < 6; i++) {
            const angle = (i * 60) * Math.PI / 180;
            const x1 = x + Math.cos(angle) * size;
            const y1 = y + Math.sin(angle) * size;
            
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x1, y1);
        }
        this.ctx.strokeStyle = '#FFFFFF';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
        
        // Center dot
        this.ctx.beginPath();
        this.ctx.arc(x, y, 1, 0, 2 * Math.PI);
        this.ctx.fill();
    }
    
    private toggleFullscreen(): void {
        if (!document.fullscreenElement) {
            // Enter fullscreen
            const gameContainer = document.getElementById('gameContainer');
            if (gameContainer && gameContainer.requestFullscreen) {
                gameContainer.requestFullscreen().then(() => {
                    this.resizeCanvasForFullscreen();
                    this.updateButtonsVisibility();
                    requestAnimationFrame(() => this.updateOverlayButtonPositions());
                }).catch(err => {
                    console.warn('Could not enter fullscreen:', err);
                });
            }
        } else {
            // Exit fullscreen
            if (document.exitFullscreen) {
                document.exitFullscreen().then(() => {
                    this.resizeCanvasToNormal();
                    this.updateButtonsVisibility();
                }).catch(err => {
                    console.warn('Could not exit fullscreen:', err);
                });
            }
        }
    }
    
    private resizeCanvasForFullscreen(): void {
        // Resize canvas to fill screen while maintaining aspect ratio and centering it
        const canvas = this.canvas;
        const aspectRatio = 800 / 600;
        
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        
        let newWidth, newHeight;
        
        if (screenWidth / screenHeight > aspectRatio) {
            // Screen is wider than game aspect ratio
            newHeight = screenHeight;
            newWidth = screenHeight * aspectRatio;
        } else {
            // Screen is taller than game aspect ratio
            newWidth = screenWidth;
            newHeight = screenWidth / aspectRatio;
        }
        
        canvas.style.width = newWidth + 'px';
        canvas.style.height = newHeight + 'px';
        canvas.style.position = 'fixed';
        canvas.style.top = '50%';
        canvas.style.left = '50%';
        canvas.style.transform = 'translate(-50%, -50%)';
        canvas.style.margin = '0';
        this.updateOverlayButtonPositions();
    }
    
    private resizeCanvasToNormal(): void {
        // Reset canvas to original size and position
        const canvas = this.canvas;
        canvas.style.width = '800px';
        canvas.style.height = '600px';
        canvas.style.position = '';
        canvas.style.top = '';
        canvas.style.left = '';
        canvas.style.transform = '';
        canvas.style.margin = '';
        this.updateOverlayButtonPositions();
    }
    
    private isFullscreen(): boolean {
        return !!(document.fullscreenElement ||
            (document as any).webkitFullscreenElement ||
            (document as any).mozFullScreenElement ||
            (document as any).msFullscreenElement);
    }

    private updateOverlayButtonPositions(): void {
        const homeBtn = document.getElementById('homeBtn') as HTMLElement | null;
        const stopGameBtn = document.getElementById('stopGameBtn') as HTMLElement | null;
        const inset = 12;
        const rect = this.canvas.getBoundingClientRect();

        if (homeBtn && this.gameStarted && homeBtn.style.display !== 'none') {
            homeBtn.style.top = `${rect.top + inset}px`;
            homeBtn.style.left = `${rect.left + inset}px`;
        }

        if (!this.isFullscreen()) {
            if (stopGameBtn) {
                stopGameBtn.style.position = '';
                stopGameBtn.style.top = '';
                stopGameBtn.style.left = '';
                stopGameBtn.style.margin = '';
            }
            return;
        }

        if (stopGameBtn && stopGameBtn.style.display !== 'none') {
            stopGameBtn.style.position = 'fixed';
            stopGameBtn.style.top = `${rect.top + inset + 52 + 8}px`;
            stopGameBtn.style.left = `${rect.left + inset}px`;
            stopGameBtn.style.margin = '0';
            stopGameBtn.style.zIndex = '10001';
        }
    }
    
    private updateButtonsVisibility(): void {
        const isFullscreen = this.isFullscreen();
        
        const themeSelector = document.getElementById('themeSelector');
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        const exitFullscreenBtn = document.getElementById('exitFullscreenBtn');
        const gameInfo = document.getElementById('gameInfo');
        const scoreText = document.getElementById('scoreText');
        const moveText = document.getElementById('moveText');
        const actionText = document.getElementById('actionText');
        const goalText = document.getElementById('goalText');
        const dangerText = document.getElementById('dangerText');
        const difficultySelector = document.getElementById('difficultySelector');
        const homeBtn = document.getElementById('homeBtn') as HTMLButtonElement | null;
        const stopGameBtn = document.getElementById('stopGameBtn') as HTMLButtonElement | null;
        
        const showHome = this.gameStarted;
        const stopEnabled = this.gameStarted && !this.gameOver && !this.gameWon;

        this.birthdaySelector.style.display = (this.gameStarted || isFullscreen) ? 'none' : 'block';
        this.updateBirthdayHint();

        if (isFullscreen) {
            // Hide buttons, score, and instructions when in fullscreen
            if (themeSelector) {
                (themeSelector as HTMLElement).style.display = 'none';
            }
            if (fullscreenBtn) {
                (fullscreenBtn as HTMLElement).style.display = 'none';
            }
            if (exitFullscreenBtn) {
                (exitFullscreenBtn as HTMLElement).style.display = 'block';
            }
            if (scoreText) {
                (scoreText as HTMLElement).style.display = 'none';
            }
            if (moveText) {
                (moveText as HTMLElement).style.display = 'none';
            }
            if (actionText) {
                (actionText as HTMLElement).style.display = 'none';
            }
            if (goalText) {
                (goalText as HTMLElement).style.display = 'none';
            }
            if (dangerText) {
                (dangerText as HTMLElement).style.display = 'none';
            }
            if (difficultySelector) {
                (difficultySelector as HTMLElement).style.display = 'none';
            }
            if (homeBtn) {
                homeBtn.style.display = showHome ? 'flex' : 'none';
            }
            if (stopGameBtn) {
                stopGameBtn.style.display = 'flex';
                stopGameBtn.disabled = !stopEnabled;
                this.updateStopButtonLabel();
            }
        } else {
            // Show buttons, score, and instructions when not in fullscreen
            if (themeSelector) {
                (themeSelector as HTMLElement).style.display = 'block';
            }
            if (fullscreenBtn) {
                (fullscreenBtn as HTMLElement).style.display = 'block';
            }
            if (exitFullscreenBtn) {
                (exitFullscreenBtn as HTMLElement).style.display = 'none';
            }
            if (scoreText) {
                (scoreText as HTMLElement).style.display = 'block';
            }
            if (moveText) {
                (moveText as HTMLElement).style.display = 'block';
            }
            if (actionText) {
                (actionText as HTMLElement).style.display = 'block';
            }
            if (goalText) {
                (goalText as HTMLElement).style.display = 'block';
            }
            if (dangerText) {
                (dangerText as HTMLElement).style.display = 'block';
            }
            if (difficultySelector) {
                (difficultySelector as HTMLElement).style.display = 'block';
            }
            if (homeBtn) {
                homeBtn.style.display = showHome ? 'flex' : 'none';
            }
            if (stopGameBtn) {
                stopGameBtn.style.display = 'flex';
                stopGameBtn.disabled = !stopEnabled;
            }
            this.updateStopButtonLabel();
        }

        this.updateOverlayButtonPositions();
    }
    
    private exitFullscreen(): void {
        if (document.exitFullscreen) {
            document.exitFullscreen().then(() => {
                this.resizeCanvasToNormal();
                this.updateButtonsVisibility();
            }).catch(err => {
                console.warn('Could not exit fullscreen:', err);
            });
        } else if ((document as any).webkitExitFullscreen) {
            (document as any).webkitExitFullscreen().then(() => {
                this.resizeCanvasToNormal();
                this.updateButtonsVisibility();
            });
        } else if ((document as any).mozCancelFullScreen) {
            (document as any).mozCancelFullScreen().then(() => {
                this.resizeCanvasToNormal();
                this.updateButtonsVisibility();
            });
        } else if ((document as any).msExitFullscreen) {
            (document as any).msExitFullscreen().then(() => {
                this.resizeCanvasToNormal();
                this.updateButtonsVisibility();
            });
        }
    }
}
