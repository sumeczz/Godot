// Inicializace hry po načtení stránky
document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    window.game = game; // Pro debugging v konzoli
});