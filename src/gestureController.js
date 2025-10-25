export class GestureController {
    constructor() {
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
            'celebrate'
        ];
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
        
        // Gesture keyword patterns
        const patterns = {
            wave: ['hello', 'hi there', 'hey', 'greetings', 'welcome'],
            point: ['look at', 'over there', 'check this', 'see that', 'pointing'],
            think: ['hmm', 'let me think', 'well', 'considering', 'pondering'],
            shrug: ['don\'t know', 'not sure', 'maybe', 'dunno', 'uncertain'],
            explain: ['because', 'so', 'therefore', 'basically', 'you see'],
            crossed: ['no', 'nope', 'disagree', 'refuse'],
            bow: ['thank you', 'thanks', 'appreciate', 'grateful', 'sorry'],
            celebrate: ['yay', 'woohoo', 'awesome', 'amazing', 'excellent', 'congratulations']
        };

        // Check each pattern
        for (const [gesture, keywords] of Object.entries(patterns)) {
            if (keywords.some(keyword => lowerText.includes(keyword))) {
                this.currentGesture = gesture;
                this.updateUI();
                return gesture;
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
        return [...this.availableGestures];
    }
}
