import { VRMExpressionPresetName } from '@pixiv/three-vrm';

export class VRMCharacter {
    constructor(vrm, emotionController) {
        this.vrm = vrm;
        this.emotionController = emotionController;
        this.currentEmotion = 'neutral';
        this.targetBlendShapes = {};
        this.currentBlendShapes = {};
        this.transitionSpeed = 2.0; // How fast emotions transition

        this.initializeBlendShapes();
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

        // Update VRM internal state
        this.vrm.update(deltaTime);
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
        setInterval(() => {
            if (this.vrm.expressionManager) {
                const blink = this.vrm.expressionManager.getExpression(VRMExpressionPresetName.Blink);
                if (blink) {
                    this.vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, 1.0);
                    setTimeout(() => {
                        this.vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, 0);
                    }, 150);
                }
            }
        }, 3000 + Math.random() * 2000);
    }
}
