export class EmotionController {
    constructor() {
        this.currentEmotion = 'neutral';
        this.emotionIntensities = {
            happy: 0,
            sad: 0,
            angry: 0,
            relaxed: 0
        };
        
        this.updateUI();
    }

    // Analyze text and extract emotion using keyword matching
    // This is a simple version - you can replace with sentiment analysis API later
    analyzeEmotion(text) {
        const emotionKeywords = {
            happy: ['happy', 'joy', 'great', 'wonderful', 'excellent', 'good', 'love', 'amazing', 'fantastic', '😊', '😄', '🎉'],
            sad: ['sad', 'sorry', 'unfortunate', 'unfortunately', 'disappointed', 'unhappy', 'depressed', '😢', '😭'],
            angry: ['angry', 'frustrated', 'annoyed', 'furious', 'upset', 'irritated', 'mad', '😠', '😡'],
            relaxed: ['calm', 'relaxed', 'peaceful', 'serene', 'gentle', 'comfortable', 'easy', '😌']
        };

        const lowerText = text.toLowerCase();
        const scores = {
            happy: 0,
            sad: 0,
            angry: 0,
            relaxed: 0
        };

        // Count keyword matches
        Object.entries(emotionKeywords).forEach(([emotion, keywords]) => {
            keywords.forEach(keyword => {
                if (lowerText.includes(keyword)) {
                    scores[emotion] += 1;
                }
            });
        });

        // Determine dominant emotion
        let maxScore = 0;
        let dominantEmotion = 'neutral';

        Object.entries(scores).forEach(([emotion, score]) => {
            if (score > maxScore) {
                maxScore = score;
                dominantEmotion = emotion;
            }
        });

        // If no keywords matched, default to relaxed for friendly tone
        if (maxScore === 0) {
            dominantEmotion = 'relaxed';
            scores.relaxed = 0.3;
        }

        // Normalize scores to 0-1 range
        const maxValue = Math.max(...Object.values(scores), 1);
        Object.keys(scores).forEach(key => {
            scores[key] = scores[key] / maxValue;
        });

        this.emotionIntensities = scores;
        this.currentEmotion = dominantEmotion;
        this.updateUI();

        return dominantEmotion;
    }

    // Parse emotion from Ollama's structured output if available
    parseEmotionFromResponse(response) {
        // Check if the response has emotion metadata
        // This can be customized based on your Ollama prompt structure
        const emotionMatch = response.match(/\[EMOTION:(\w+)\]/i);
        if (emotionMatch) {
            const emotion = emotionMatch[1].toLowerCase();
            if (['happy', 'sad', 'angry', 'relaxed', 'surprised', 'neutral'].includes(emotion)) {
                this.currentEmotion = emotion;
                this.updateUI();
                return emotion;
            }
        }

        // Fallback to keyword analysis
        return this.analyzeEmotion(response);
    }

    setEmotion(emotion, intensity = 1.0) {
        this.currentEmotion = emotion;
        this.emotionIntensities[emotion] = intensity;
        this.updateUI();
    }

    updateUI() {
        // Update emotion display
        const display = document.getElementById('emotion-display');
        if (display) {
            display.textContent = this.currentEmotion.charAt(0).toUpperCase() + this.currentEmotion.slice(1);
        }

        // Update bars
        Object.entries(this.emotionIntensities).forEach(([emotion, intensity]) => {
            const bar = document.getElementById(`${emotion}-bar`);
            if (bar) {
                bar.style.width = `${intensity * 100}%`;
            }
        });
    }

    getCurrentEmotion() {
        return this.currentEmotion;
    }

    getEmotionIntensities() {
        return { ...this.emotionIntensities };
    }
}
