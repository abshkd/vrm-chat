export class GestureController {
    constructor(animationManager = null) {
        this.animationManager = animationManager;
        this.currentGesture = 'idle';
    }

    setAnimationManager(animationManager) {
        this.animationManager = animationManager;
    }

    parseGestureFromResponse(text) {
        console.log('Parsing gesture from text:', text);
        
        // Look for [GESTURE:name] tag
        const gestureMatch = text.match(/\[GESTURE:([^\]]+)\]/i);
        if (gestureMatch) {
            const gesture = gestureMatch[1].trim().toLowerCase();
            console.log('Found gesture tag:', gesture);
            
            // Check if animation is loaded
            const loadedAnimNames = Object.keys(this.animationManager?.animations || {});
            console.log('Available animations:', loadedAnimNames);
            
            if (loadedAnimNames.includes(gesture)) {
                this.currentGesture = gesture;
                this.updateUI();
                console.log('Gesture matched and accepted:', gesture);
                return gesture;
            } else {
                console.warn('Gesture not in loaded animations:', gesture);
            }
        } else {
            console.log('No [GESTURE:] tag found in text');
        }

        console.log('Defaulting to idle');
        return 'idle';
    }

    updateUI() {
        const display = document.getElementById('gesture-display');
        if (display) {
            const capitalizedGesture = this.currentGesture.charAt(0).toUpperCase() + this.currentGesture.slice(1);
            display.textContent = `Gesture: ${capitalizedGesture}`;
        }
    }

    getCurrentGesture() {
        return this.currentGesture;
    }

    getAvailableGestures() {
        if (this.animationManager && this.animationManager.animations) {
            return Object.keys(this.animationManager.animations);
        }
        return ['idle'];
    }
}
