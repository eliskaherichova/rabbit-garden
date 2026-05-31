export class InputHandler {
    private keys: Set<string> = new Set();
    private justPressed: Set<string> = new Set();
    private previousKeys: Set<string> = new Set();

    constructor() {
        this.setupEventListeners();
    }

    private setupEventListeners(): void {
        window.addEventListener('keydown', (event) => {
            // Prevent default scrolling and other browser behaviors for game keys
            const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyP'];
            if (gameKeys.includes(event.code)) {
                event.preventDefault();
            }
            this.keys.add(event.code);
        });

        window.addEventListener('keyup', (event) => {
            this.keys.delete(event.code);
        });
    }
    
    update(): void {
        // Update just pressed keys
        this.justPressed.clear();
        for (const key of this.keys) {
            if (!this.previousKeys.has(key)) {
                this.justPressed.add(key);
            }
        }
        
        // Update previous keys for next frame
        this.previousKeys.clear();
        for (const key of this.keys) {
            this.previousKeys.add(key);
        }
    }

    isKeyPressed(keyCode: string): boolean {
        return this.keys.has(keyCode);
    }
    
    isKeyJustPressed(keyCode: string): boolean {
        return this.justPressed.has(keyCode);
    }

    // Convenience methods for common keys (held)
    isUpPressed(): boolean {
        return this.isKeyPressed('KeyW') || this.isKeyPressed('ArrowUp');
    }

    isDownPressed(): boolean {
        return this.isKeyPressed('KeyS') || this.isKeyPressed('ArrowDown');
    }

    isLeftPressed(): boolean {
        return this.isKeyPressed('KeyA') || this.isKeyPressed('ArrowLeft');
    }

    isRightPressed(): boolean {
        return this.isKeyPressed('KeyD') || this.isKeyPressed('ArrowRight');
    }
    
    // Convenience methods for just pressed keys
    isUpJustPressed(): boolean {
        return this.isKeyJustPressed('KeyW') || this.isKeyJustPressed('ArrowUp');
    }

    isDownJustPressed(): boolean {
        return this.isKeyJustPressed('KeyS') || this.isKeyJustPressed('ArrowDown');
    }

    isLeftJustPressed(): boolean {
        return this.isKeyJustPressed('KeyA') || this.isKeyJustPressed('ArrowLeft');
    }

    isRightJustPressed(): boolean {
        return this.isKeyJustPressed('KeyD') || this.isKeyJustPressed('ArrowRight');
    }
}
