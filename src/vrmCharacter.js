import { VRMExpressionPresetName } from '@pixiv/three-vrm';
import { AnimationManager } from './animationManager.js';

export class VRMCharacter {
    constructor(vrm, emotionController) {
        this.vrm = vrm;
        this.emotionController = emotionController;
        this.currentEmotion = 'neutral';
        this.targetBlendShapes = {};
        this.currentBlendShapes = {};
        this.transitionSpeed = 2.0;

        this.time = 0;
        this.isSpeaking = false;
        this.speakingIntensity = 0;
        this.currentGesture = 'idle';

        // Use proper animation system
        this.animationManager = new AnimationManager(vrm);

        this.initializeBlendShapes();
        this.startBlinking();
        
        // Idle animation will be basic breathing until user loads animations
        this.breathingIntensity = 0.02;
        this.breathSpeed = 1.2;
    }

    initializeBlendShapes() {
        // Map our emotion system to VRM blend shapes
        this.emotionToBlendShapeMap = {
            happy: {
                [VRMExpressionPresetName.Happy]: 1.0,
                [VRMExpressionPresetName.Relaxed]: 0.3
            },
            sad: {
                [VRMExpressionPresetName.Sad]: 1.0,
                [VRMExpressionPresetName.Relaxed]: 0.0
            },
            angry: {
                [VRMExpressionPresetName.Angry]: 1.0
            },
            surprised: {
                [VRMExpressionPresetName.Surprised]: 1.0
            },
            relaxed: {
                [VRMExpressionPresetName.Relaxed]: 1.0,
                [VRMExpressionPresetName.Happy]: 0.2
            },
            neutral: {
                [VRMExpressionPresetName.Neutral]: 1.0
            }
        };

        // Initialize current blend shapes to neutral
        this.setEmotion('neutral');
    }

    setEmotion(emotion) {
        this.currentEmotion = emotion;
        
        // Get target blend shapes for this emotion
        const emotionMap = this.emotionToBlendShapeMap[emotion] || this.emotionToBlendShapeMap.neutral;
        
        // Reset all to 0 first
        this.targetBlendShapes = {};
        Object.values(VRMExpressionPresetName).forEach(name => {
            this.targetBlendShapes[name] = 0;
        });

        // Set target values for this emotion
        Object.entries(emotionMap).forEach(([blendShape, value]) => {
            this.targetBlendShapes[blendShape] = value;
        });

        console.log(`Setting emotion to: ${emotion}`, this.targetBlendShapes);
    }

    update(deltaTime) {
        if (!this.vrm.expressionManager) return;

        this.time += deltaTime;

        // Update animations
        this.animationManager.update(deltaTime);

        // Smoothly transition blend shapes
        Object.entries(this.targetBlendShapes).forEach(([blendShape, targetValue]) => {
            const currentValue = this.currentBlendShapes[blendShape] || 0;
            const newValue = this.lerp(currentValue, targetValue, deltaTime * this.transitionSpeed);
            
            this.currentBlendShapes[blendShape] = newValue;
            
            const expression = this.vrm.expressionManager.getExpression(blendShape);
            if (expression) {
                this.vrm.expressionManager.setValue(blendShape, newValue);
            }
        });

        // Simple breathing if no animation playing
        if (!this.animationManager.currentAction) {
            const breathCycle = Math.sin(this.time * this.breathSpeed) * this.breathingIntensity;
            if (this.vrm.humanoid) {
                const chest = this.vrm.humanoid.getNormalizedBoneNode('chest');
                if (chest) {
                    chest.rotation.x = breathCycle * 0.3;
                }
            }
        }

        // Speaking animation (mouth movement)
        this.applySpeaking(deltaTime);

        // Update VRM internal state
        this.vrm.update(deltaTime);
    }

    setGesture(gestureName, duration = 3) {
        this.currentGesture = gestureName;
        console.log(`Setting gesture: ${gestureName}`);
        
        // Check if animation is loaded
        if (this.animationManager.animations[gestureName]) {
            const loop = (gestureName === 'idle');
            this.animationManager.playAnimation(gestureName, loop);
            
            if (!loop) {
                setTimeout(() => {
                    if (this.currentGesture === gestureName) {
                        // Return to idle after gesture completes
                        this.setGesture('idle');
                    }
                }, duration * 1000);
            }
        } else {
            console.warn(`Animation "${gestureName}" not loaded. Available:`, Object.keys(this.animationManager.animations));
        }
    }

    applySpeaking(deltaTime) {
        // Fade out speaking intensity when not speaking
        if (!this.isSpeaking) {
            this.speakingIntensity = this.lerp(this.speakingIntensity, 0, deltaTime * 5);
        } else {
            this.speakingIntensity = this.lerp(this.speakingIntensity, 1, deltaTime * 10);
        }

        // Apply mouth movement when speaking
        if (this.speakingIntensity > 0.01 && this.vrm.expressionManager) {
            // Random mouth movement to simulate talking
            const mouthValue = Math.abs(Math.sin(this.time * 15)) * this.speakingIntensity * 0.6;
            
            // Try to use 'aa' blend shape (open mouth) if available
            const aa = this.vrm.expressionManager.getExpression('aa');
            if (aa) {
                this.vrm.expressionManager.setValue('aa', mouthValue);
            }
        }
    }

    // Call this when the character starts speaking
    startSpeaking() {
        this.isSpeaking = true;
    }

    // Call this when the character stops speaking
    stopSpeaking() {
        this.isSpeaking = false;
    }

    lerp(start, end, t) {
        return start + (end - start) * Math.min(t, 1);
    }

    // Utility: Make character look at a point
    lookAt(x, y, z) {
        if (this.vrm.lookAt) {
            this.vrm.lookAt.target.set(x, y, z);
        }
    }

    // Add blinking behavior
    startBlinking() {
        const blink = () => {
            if (this.vrm.expressionManager) {
                const blinkExpression = this.vrm.expressionManager.getExpression(VRMExpressionPresetName.Blink);
                if (blinkExpression) {
                    this.vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, 1.0);
                    setTimeout(() => {
                        if (this.vrm.expressionManager) {
                            this.vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, 0);
                        }
                    }, 150);
                }
            }
            
            // Schedule next blink (3-5 seconds)
            setTimeout(blink, 3000 + Math.random() * 2000);
        };
        
        // Start blinking after 1 second
        setTimeout(blink, 1000);
    }
}
