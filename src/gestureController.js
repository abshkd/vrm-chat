export class GestureController {
    constructor(animationManager = null) {
        this.animationManager = animationManager;
        this.currentGesture = 'idle';
        this.availableGestures = [
            'idle',
            'wave',
            'point', 
            'think',
            'shrug',
            'explain',
            'crossed',
            'bow',
            'celebrate',
            'dance',
            'jump',
            'run',
            'walk'
        ];
    }

    setAnimationManager(animationManager) {
        this.animationManager = animationManager;
    }

    // Parse gesture from LLM response
    parseGestureFromResponse(text) {
        // Look for explicit gesture tag like [GESTURE:wave]
        const gestureMatch = text.match(/\[GESTURE:(\w+)\]/i);
        if (gestureMatch) {
            const gesture = gestureMatch[1].toLowerCase();
            console.log('Found explicit gesture tag:', gesture);
            if (this.availableGestures.includes(gesture)) {
                this.currentGesture = gesture;
                this.updateUI();
                console.log('Gesture accepted:', gesture);
                return gesture;
            } else {
                console.warn('Unknown gesture:', gesture);
            }
        }

        // Fallback: keyword-based gesture detection
        const detected = this.detectGestureFromKeywords(text);
        console.log('Keyword-based gesture detection result:', detected);
        return detected;
    }

    detectGestureFromKeywords(text) {
        const lowerText = text.toLowerCase();
        
        // First check if we have animations loaded that match keywords
        const loadedAnimNames = Object.keys(this.animationManager?.animations || {});
        
        // Gesture keyword patterns - now checks loaded animations first
        const patterns = {
            wave: ['hello', 'hi there', 'hey', 'greetings', 'welcome'],
            point: ['look at', 'over there', 'check this', 'see that', 'pointing'],
            think: ['hmm', 'let me think', 'well', 'considering', 'pondering'],
            shrug: ['don\'t know', 'not sure', 'maybe', 'dunno', 'uncertain'],
            explain: ['because', 'so', 'therefore', 'basically', 'you see'],
            crossed: ['no', 'nope', 'disagree', 'refuse'],
            bow: ['thank you', 'thanks', 'appreciate', 'grateful', 'sorry'],
            celebrate: ['yay', 'woohoo', 'awesome', 'amazing', 'excellent', 'congratulations'],
            dance: ['dance', 'dancing', 'groove'],
            jump: ['jump', 'jumping', 'leap'],
            run: ['run', 'running'],
            walk: ['walk', 'walking']
        };

        // Check each pattern
        for (const [gesture, keywords] of Object.entries(patterns)) {
            if (keywords.some(keyword => lowerText.includes(keyword))) {
                // Check if this animation is loaded
                if (loadedAnimNames.includes(gesture)) {
                    this.currentGesture = gesture;
                    this.updateUI();
                    return gesture;
                }
            }
        }

        // Fallback: if no keyword match, try to find any loaded animation name in the text
        for (const animName of loadedAnimNames) {
            if (lowerText.includes(animName)) {
                this.currentGesture = animName;
                this.updateUI();
                return animName;
            }
        }

        // Default to idle
        this.currentGesture = 'idle';
        this.updateUI();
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
        // Return loaded animations if available, otherwise return default list
        if (this.animationManager && this.animationManager.animations) {
            return Object.keys(this.animationManager.animations);
        }
        return [...this.availableGestures];
    }
}
