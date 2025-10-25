import { VRMExpressionPresetName } from '@pixiv/three-vrm';

export class VRMCharacter {
    constructor(vrm, emotionController) {
        this.vrm = vrm;
        this.emotionController = emotionController;
        this.currentEmotion = 'neutral';
        this.targetBlendShapes = {};
        this.currentBlendShapes = {};
        this.transitionSpeed = 2.0; // How fast emotions transition

        // Animation state
        this.time = 0;
        this.breathingIntensity = 0.02;
        this.idleMovementIntensity = 0.3;
        this.headBobSpeed = 0.8;
        this.breathSpeed = 1.2;
        
        // Random movement timers
        this.nextHeadMovementTime = Math.random() * 3;
        this.targetHeadRotation = { x: 0, y: 0 };
        this.currentHeadRotation = { x: 0, y: 0 };

        // Speaking animation
        this.isSpeaking = false;
        this.speakingIntensity = 0;

        this.initializeBlendShapes();
        this.startBlinking();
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

        // Smoothly transition blend shapes
        Object.entries(this.targetBlendShapes).forEach(([blendShape, targetValue]) => {
            const currentValue = this.currentBlendShapes[blendShape] || 0;
            const newValue = this.lerp(currentValue, targetValue, deltaTime * this.transitionSpeed);
            
            this.currentBlendShapes[blendShape] = newValue;
            
            // Apply to VRM
            const expression = this.vrm.expressionManager.getExpression(blendShape);
            if (expression) {
                this.vrm.expressionManager.setValue(blendShape, newValue);
            }
        });

        // === IDLE ANIMATIONS ===
        
        // 1. Breathing animation (subtle chest/spine movement)
        this.applyBreathing();

        // 2. Random head movements (looking around slightly)
        this.applyHeadMovements(deltaTime);

        // 3. Slight body sway
        this.applyBodySway();

        // 4. Speaking animation (mouth movement)
        this.applySpeaking(deltaTime);

        // Update VRM internal state
        this.vrm.update(deltaTime);
    }

    applyBreathing() {
        // Breathing cycle using sine wave
        const breathCycle = Math.sin(this.time * this.breathSpeed) * this.breathingIntensity;
        
        // Apply to spine if available
        if (this.vrm.humanoid) {
            const spine = this.vrm.humanoid.getNormalizedBoneNode('spine');
            if (spine) {
                spine.rotation.x = breathCycle * 0.5;
            }
            
            const chest = this.vrm.humanoid.getNormalizedBoneNode('chest');
            if (chest) {
                chest.rotation.x = breathCycle * 0.3;
            }
        }
    }

    applyHeadMovements(deltaTime) {
        // Random head movements every few seconds
        if (this.time >= this.nextHeadMovementTime) {
            this.nextHeadMovementTime = this.time + 3 + Math.random() * 4;
            
            // New random target rotation
            this.targetHeadRotation = {
                x: (Math.random() - 0.5) * 0.15, // Up/down
                y: (Math.random() - 0.5) * 0.3   // Left/right
            };
        }

        // Smoothly interpolate to target rotation
        this.currentHeadRotation.x = this.lerp(
            this.currentHeadRotation.x,
            this.targetHeadRotation.x,
            deltaTime * 0.5
        );
        this.currentHeadRotation.y = this.lerp(
            this.currentHeadRotation.y,
            this.targetHeadRotation.y,
            deltaTime * 0.5
        );

        // Apply to head bone
        if (this.vrm.humanoid) {
            const head = this.vrm.humanoid.getNormalizedBoneNode('head');
            if (head) {
                head.rotation.x = this.currentHeadRotation.x;
                head.rotation.y = this.currentHeadRotation.y;
            }
        }
    }

    applyBodySway() {
        // Very subtle body sway using sine waves with different frequencies
        const swayX = Math.sin(this.time * 0.5) * 0.008;
        const swayZ = Math.cos(this.time * 0.7) * 0.008;

        if (this.vrm.humanoid) {
            const hips = this.vrm.humanoid.getNormalizedBoneNode('hips');
            if (hips) {
                hips.rotation.x = swayX;
                hips.rotation.z = swayZ;
            }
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
