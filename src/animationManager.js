import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

export class AnimationManager {
    constructor(vrm) {
        this.vrm = vrm;
        this.mixer = new THREE.AnimationMixer(vrm.scene);
        this.currentAction = null;
        this.animations = {};
        this.loadingPromises = {};
    }

    // Load from local FBX file
    async loadAnimationFromFile(name, file) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            const loader = new FBXLoader();
            const url = URL.createObjectURL(file);
            const fbx = await loader.loadAsync(url);
            URL.revokeObjectURL(url);

            if (fbx.animations && fbx.animations.length > 0) {
                const clip = fbx.animations[0];
                this.animations[name] = clip;
                console.log(`Animation ${name} loaded:`, clip);
                return clip;
            } else {
                console.error(`No animations found in FBX: ${name}`);
                return null;
            }
        } catch (error) {
            console.error(`Error loading animation ${name}:`, error);
            return null;
        }
    }

    async playAnimation(name, loop = false, fadeTime = 0.3) {
        const clip = this.animations[name];
        
        if (!clip) {
            console.warn(`Animation not loaded: ${name}`);
            return;
        }

        const action = this.mixer.clipAction(clip);
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        action.clampWhenFinished = true;

        if (this.currentAction && this.currentAction !== action) {
            action.reset();
            action.fadeIn(fadeTime);
            this.currentAction.fadeOut(fadeTime);
        }

        action.play();
        this.currentAction = action;

        console.log(`Playing animation: ${name}, loop: ${loop}`);
    }

    update(deltaTime) {
        this.mixer.update(deltaTime);
    }

    stopAll() {
        if (this.currentAction) {
            this.currentAction.stop();
            this.currentAction = null;
        }
    }
}
