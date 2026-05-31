import { Game } from './Game';

function main(): void {
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    if (!canvas) {
        throw new Error('Could not find game canvas');
    }

    try {
        const game = new Game(canvas);
        game.start();
        console.log('Rabbit Hopping Game started!');
    } catch (error) {
        console.error('Failed to start game:', error);
    }
}

// Start the game when the DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
} else {
    main();
}