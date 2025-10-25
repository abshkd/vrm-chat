import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { retargetAnimation } from 'vrm-mixamo-retarget';

export class AnimationManager {
    constructor(vrm) {
        this.vrm = vrm;
        this.mixer = new THREE.AnimationMixer(vrm.scene);
        this.currentAction = null;
        this.animations = {};
    }

    // Load FBX and retarget to VRM
    async loadAnimationFromFile(name, file) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            const loader = new FBXLoader();
            const url = URL.createObjectURL(file);
            const fbx = await loader.loadAsync(url);
            URL.revokeObjectURL(url);

            // Retarget FBX animation to VRM skeleton
            const clip = retargetAnimation(fbx, this.vrm);
            
            if (clip) {
                this.animations[name] = clip;
                console.log(`FBX animation ${name} retargeted to VRM:`, clip);
                return clip;
            } else {
                console.error(`Failed to retarget FBX: ${name}`);
                return null;
            }
        } catch (error) {
            console.error(`Error loading FBX ${name}:`, error);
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
