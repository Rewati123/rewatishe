// hooks/useMediaPipe.js
import { useEffect, useState } from 'react';

export const useMediaPipe = () => {
  const [faceMesh, setFaceMesh] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    
    const loadMediaPipe = async () => {
      try {
        if (typeof window === 'undefined') return;

        console.log('Loading MediaPipe via CDN...');
        
        // Load only scripts needed for face mesh (blink detection)
        const scripts = [
          'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js',
          'https://cdn.jsdelivr.net/npm/@mediapipe/control_utils@0.6.1675466023/control_utils.js',
          'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1675466124/drawing_utils.js',
          'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/face_mesh.js'
        ];

        const loadScript = (src) => {
          return new Promise((resolve, reject) => {
            // Check if script is already loaded
            if (document.querySelector(`script[src*="${src.split('@')[0].split('/').pop()}"]`)) {
              console.log(`Script already loaded: ${src}`);
              resolve();
              return;
            }
            
            console.log(`Loading script: ${src}`);
            const script = document.createElement('script');
            script.src = src;
            script.crossOrigin = 'anonymous';
            script.onload = () => {
              console.log(`Script loaded: ${src}`);
              resolve();
            };
            script.onerror = (err) => {
              console.error(`Script failed to load: ${src}`, err);
              reject(err);
            };
            document.head.appendChild(script);
          });
        };

        // Load all scripts in sequence
        for (const script of scripts) {
          await loadScript(script);
        }

        console.log('All MediaPipe scripts loaded successfully');

        // Wait a bit for scripts to initialize
        await new Promise(resolve => setTimeout(resolve, 500));

        // Check if required global objects are available
        if (!window.FaceMesh) {
          console.error('FaceMesh not available on window object');
          throw new Error('FaceMesh global object not available');
        }

        if (!window.Camera) {
          console.error('Camera not available on window object');
          throw new Error('Camera global object not available');
        }

        console.log('MediaPipe global objects available, initializing...');

        // Initialize FaceMesh for blink detection
        const newFaceMesh = new window.FaceMesh({
          locateFile: (file) => {
            const baseUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619';
            console.log(`Loading MediaPipe file: ${baseUrl}/${file}`);
            return `${baseUrl}/${file}`;
          }
        });

        newFaceMesh.setOptions({
          maxNumFaces: 5, // Allow detection of multiple faces for warning purposes
          refineLandmarks: true,
          minDetectionConfidence: 0.3,
          minTrackingConfidence: 0.3
        });

        console.log('MediaPipe initialized successfully');
        console.log('FaceMesh instance:', !!newFaceMesh);

        if (isMounted) {
          setFaceMesh(newFaceMesh);
          setIsLoaded(true);
          setError(null);
        }

      } catch (err) {
        console.error('MediaPipe loading error:', err);
        
        // Check if this is a CSP-related error
        if (err.message && (err.message.includes('Content Security Policy') || err.message.includes('connect-src'))) {
          console.error('CSP Error: MediaPipe requires https://cdn.jsdelivr.net to be added to connect-src directive');
        }
        
        if (isMounted) {
          setError(err.message || 'Failed to load MediaPipe');
          setIsLoaded(false);
        }
      }
    };

    loadMediaPipe();

    return () => {
      isMounted = false;
      if (faceMesh) {
        try {
          faceMesh.close();
        } catch (e) {
          console.warn('Error closing FaceMesh:', e);
        }
      }
    };
  }, []);

  return { faceMesh, isLoaded, error };
};
