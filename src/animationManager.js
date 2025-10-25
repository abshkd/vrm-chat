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

    // Auto-load all FBX files from animations folder
    async autoLoadAnimations() {
        console.log('Auto-loading animations from /animations/ folder...');
        
        try {
            // Try to fetch the folder listing (works with vite dev server)
            const response = await fetch(this.autoLoadFolder);
            const html = await response.text();
            
            // Extract .fbx filenames from directory listing
            const fbxMatches = html.match(/href="([^"]+\.fbx)"/gi);
            
            if (fbxMatches && fbxMatches.length > 0) {
                const fbxFiles = fbxMatches.map(match => {
                    const filename = match.match(/href="([^"]+)"/i)[1];
                    return filename;
                });
                
                for (const filename of fbxFiles) {
                    const name = filename.replace('.fbx', '').toLowerCase();
                    const url = `${this.autoLoadFolder}${filename}`;
                    await this.loadAnimationFromUrl(name, url);
                }
                
                console.log(`Auto-loaded ${fbxFiles.length} animations:`, Object.keys(this.animations));
                
                // Start with idle if available
                if (this.animations['idle']) {
                    this.playAnimation('idle', true);
                }
                
                return Object.keys(this.animations);
            } else {
                console.log('No FBX files found in /animations/ folder');
                return [];
            }
        } catch (error) {
            console.log('Could not auto-load animations (folder not available):', error.message);
            return [];
        }
    }

    // Load FBX from URL
    async loadAnimationFromUrl(name, url) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            const loader = new FBXLoader();
            const fbx = await loader.loadAsync(url);
            
            const clip = retargetAnimation(fbx, this.vrm);
            
            if (clip) {
                this.animations[name] = clip;
                console.log(`Loaded animation: ${name}`);
                return clip;
            } else {
                console.error(`Failed to retarget: ${name}`);
                return null;
            }
        } catch (error) {
            console.error(`Error loading ${name} from ${url}:`, error);
            return null;
        }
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
