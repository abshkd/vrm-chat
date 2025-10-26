import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { retargetAnimation } from 'vrm-mixamo-retarget';

export class AnimationManager {
    constructor(vrm) {
        this.vrm = vrm;
        this.mixer = new THREE.AnimationMixer(vrm.scene);
        this.currentAction = null;
        this.animations = {};
        this.autoLoadFolder = '/animations/';
    }

    async autoLoadAnimations() {
        // Vite doesn't serve directory listings, so we try each file individually
        const filesToTry = [
            'idle.fbx',
            'Angry.fbx',
            'Blow A Kiss.fbx',
            'Catwalk Walk Turn 180 Tight.fbx',
            'Hip Hop Dancing.fbx',
            'kiss.fbx',
            'Rumba Dancing.fbx',
            'Snake Hip Hop Dance.fbx',
            'wave.fbx'
        ];
        
        for (const filename of filesToTry) {
            try {
                const name = filename.replace('.fbx', '').toLowerCase();
                await this.loadAnimationFromUrl(name, `/animations/${filename}`);
            } catch (error) {
                // File doesn't exist, skip
            }
        }
        
        // Start idle
        if (this.animations['idle']) {
            this.playAnimation('idle', true);
        }
        
        return Object.keys(this.animations);
    }

    async loadAnimationFromUrl(name, url) {
        if (this.animations[name]) return this.animations[name];

        const loader = new FBXLoader();
        const fbx = await loader.loadAsync(url);
        const clip = retargetAnimation(fbx, this.vrm);
        
        if (clip) {
            this.animations[name] = clip;
        }
        return clip;
    }

    // Load FBX from file upload
    async loadAnimationFromFile(name, file) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            const loader = new FBXLoader();
            const url = URL.createObjectURL(file);
            const fbx = await loader.loadAsync(url);
            URL.revokeObjectURL(url);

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

        // If not looping, return to idle when done
        if (!loop && clip.duration) {
            const duration = clip.duration;
            setTimeout(() => {
                if (this.animations['idle'] && this.currentAction === action) {
                    console.log('Animation finished, returning to idle');
                    this.playAnimation('idle', true);
                }
            }, duration * 1000);
        }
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
