// Input System
class InputManager {
    constructor(player, camera) {
        this.player = player;
        this.camera = camera;
        this.keys = {};
        this.isGameActive = false;
        this.lastTapTime = 0;
        this.lastTapX = 0;
        this.lastTapY = 0;
        this.tapTimeout = null;

        this.setupKeyboardControls();
        this.setupTouchControls();

        this.movementToggles = {
            KeyW: document.getElementById('mh-forward'),
            KeyA: document.getElementById('mh-left'),
            KeyS: document.getElementById('mh-back'),
            KeyD: document.getElementById('mh-right')
        };
    }

    setupKeyboardControls() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            if ([
                'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
                'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE',
                'KeyR', 'KeyF', 'Space', 'KeyP', 'KeyO'
            ].includes(e.code)) {
                e.preventDefault();
            }

            if (!this.isGameActive) return;

            if (e.code === 'Space') this.player.jump();
            if (e.code === 'KeyP') window.dispatchEvent(new CustomEvent('placeBlock'));
            if (e.code === 'KeyO') window.dispatchEvent(new CustomEvent('removeBlock'));
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        document.addEventListener('mousedown', (e) => {
            if (!this.isGameActive) return;
            if (e.target !== document.getElementById('gameCanvas')) return;

            if (e.button === 0) {
                window.dispatchEvent(new CustomEvent('placeBlock'));
            } else if (e.button === 2) {
                window.dispatchEvent(new CustomEvent('removeBlock'));
                e.preventDefault();
            }
        });

        document.addEventListener('contextmenu', (e) => {
            if (this.isGameActive) e.preventDefault();
        });
    }

    setupTouchControls() {
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return;

        const isTouchOnMobileUI = (target) => {
            return target && target.closest &&
                target.closest('.mobile-controls, .mobile-tutorial-overlay, .menu');
        };

        canvas.addEventListener('touchend', (e) => {
            if (!this.isGameActive || isTouchOnMobileUI(e.target)) return;
            if (!e.changedTouches || e.changedTouches.length === 0) return;

            const touch = e.changedTouches[0];
            const now = performance.now();
            const x = touch.clientX;
            const y = touch.clientY;
            const elapsed = now - this.lastTapTime;
            const distance = Math.hypot(x - this.lastTapX, y - this.lastTapY);

            if (elapsed < 300 && distance < 40) {
                clearTimeout(this.tapTimeout);
                this.lastTapTime = 0;
                window.dispatchEvent(new CustomEvent('removeBlock'));
                this.vibrate(50);
                this.showTapIndicator(x, y, 'remove');
                return;
            }

            this.lastTapTime = now;
            this.lastTapX = x;
            this.lastTapY = y;

            this.tapTimeout = setTimeout(() => {
                const width = canvas.clientWidth;
                const height = canvas.clientHeight;
                const centerTap = x >= width * 0.3 && x <= width * 0.7 &&
                    y >= height * 0.3 && y <= height * 0.7;

                if (centerTap) {
                    window.dispatchEvent(new CustomEvent('placeBlock'));
                    this.vibrate(20);
                    this.showTapIndicator(x, y, 'place');
                    return;
                }

                if (x < width * 0.5) {
                    if (y < height * 0.33) this.keys.KeyW = !this.keys.KeyW;
                    else if (y > height * 0.66) this.keys.KeyS = !this.keys.KeyS;
                    else if (x < width * 0.25) this.keys.KeyA = !this.keys.KeyA;
                    else this.keys.KeyD = !this.keys.KeyD;
                    this.updateMovementHud();
                } else {
                    if (y < height * 0.33) this.camera.rotatePitch(-0.12);
                    else if (y > height * 0.66) this.camera.rotatePitch(0.12);
                    else if (x > width * 0.75) this.camera.rotateYaw(-0.28);
                    else this.camera.rotateYaw(0.28);
                    this.vibrate(10);
                }
            }, 260);
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (this.isGameActive) e.preventDefault();
        }, { passive: false });

        document.querySelectorAll('.mobile-btn').forEach((button) => {
            const action = button.dataset.action;

            const startAction = (e) => {
                if (!this.isGameActive) return;

                switch (action) {
                    case 'move-forward': this.keys.KeyW = true; break;
                    case 'move-backward': this.keys.KeyS = true; break;
                    case 'move-left': this.keys.KeyA = true; break;
                    case 'move-right': this.keys.KeyD = true; break;
                    case 'place-block':
                        window.dispatchEvent(new CustomEvent('placeBlock'));
                        this.vibrate(20);
                        break;
                    case 'remove-block':
                        window.dispatchEvent(new CustomEvent('removeBlock'));
                        this.vibrate(50);
                        break;
                    case 'jump':
                        this.player.jump();
                        break;
                    case 'switch-player':
                        window.dispatchEvent(new CustomEvent('switchPlayerTouch'));
                        break;
                }
                this.updateMovementHud();
                e.preventDefault();
            };

            const stopAction = (e) => {
                if (action === 'move-forward') this.keys.KeyW = false;
                if (action === 'move-backward') this.keys.KeyS = false;
                if (action === 'move-left') this.keys.KeyA = false;
                if (action === 'move-right') this.keys.KeyD = false;
                this.updateMovementHud();
                if (e) e.preventDefault();
            };

            button.addEventListener('touchstart', startAction, { passive: false });
            button.addEventListener('touchend', stopAction, { passive: false });
            button.addEventListener('touchcancel', stopAction, { passive: false });
            button.addEventListener('mousedown', startAction);
            button.addEventListener('mouseup', stopAction);
            button.addEventListener('mouseleave', stopAction);
        });
    }

    update() {
        this.player.moveForward = Boolean(this.keys.KeyW || this.keys.ArrowUp);
        this.player.moveBackward = Boolean(this.keys.KeyS || this.keys.ArrowDown);
        this.player.moveLeft = Boolean(this.keys.KeyA || this.keys.ArrowLeft);
        this.player.moveRight = Boolean(this.keys.KeyD || this.keys.ArrowRight);

        if (this.keys.KeyQ) this.camera.rotateYaw(0.04);
        if (this.keys.KeyE) this.camera.rotateYaw(-0.04);
        if (this.keys.KeyR) this.camera.rotatePitch(0.03);
        if (this.keys.KeyF) this.camera.rotatePitch(-0.03);
    }

    activateGame() {
        this.isGameActive = true;
    }

    deactivateGame() {
        this.isGameActive = false;
    }

    resetInput() {
        this.keys = {};
        this.player.moveForward = false;
        this.player.moveBackward = false;
        this.player.moveLeft = false;
        this.player.moveRight = false;
        this.updateMovementHud();
    }

    vibrate(pattern) {
        try {
            if (navigator.vibrate) navigator.vibrate(pattern);
        } catch (error) {
            // Vibration is optional and unavailable in many browsers.
        }
    }

    updateMovementHud() {
        Object.entries(this.movementToggles).forEach(([key, element]) => {
            if (!element) return;
            element.classList.toggle('active', Boolean(this.keys[key]));
        });
    }

    showTapIndicator(clientX, clientY, type) {
        const indicator = document.createElement('div');
        indicator.className = 'tap-indicator';
        indicator.style.left = `${clientX}px`;
        indicator.style.top = `${clientY}px`;
        indicator.style.background = type === 'remove'
            ? 'rgba(255,80,80,0.14)'
            : 'rgba(80,255,120,0.12)';
        document.body.appendChild(indicator);
        requestAnimationFrame(() => indicator.classList.add('show'));
        setTimeout(() => {
            indicator.classList.remove('show');
            setTimeout(() => indicator.remove(), 260);
        }, 420);
    }
}
