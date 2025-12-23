
import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  analyzer: AnalyserNode | null;
  isPlaying: boolean;
}

/**
 * Frequency Spectrum Visualizer
 * Uses Canvas API to draw a live bar-graph representing audio frequency intensities.
 */
export const Visualizer: React.FC<VisualizerProps> = ({ analyzer, isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Fix: Initialize with 0 to satisfy TypeScript requirement for 1 argument in useRef
  const animationRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyzer) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Binary frequency data buffer
    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    /** Main drawing loop */
    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      
      // Fetch live frequency data from the AnalyserNode
      analyzer.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        // Map 0-255 frequency amplitude to canvas height
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
        
        // Create futuristic cyan-to-purple gradient
        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, 'rgba(34, 211, 238, 0.1)');
        gradient.addColorStop(0.5, 'rgba(34, 211, 238, 0.8)');
        gradient.addColorStop(1, 'rgba(139, 92, 246, 0.8)');

        ctx.fillStyle = gradient;
        
        // Draw individual frequency bars
        const roundedHeight = Math.max(2, barHeight);
        ctx.fillRect(x, canvas.height - roundedHeight, barWidth - 2, roundedHeight);

        x += barWidth;
      }
    };

    if (isPlaying) {
      draw();
    } else {
      // If not playing, stop animation and clear canvas
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw a subtle "heartbeat" baseline
      ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
      ctx.fillRect(0, canvas.height - 2, canvas.width, 2);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [analyzer, isPlaying]);

  return (
    <div className="w-full h-32 relative">
      <div className="absolute inset-0 bg-cyan-500/5 blur-lg"></div>
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={128} 
        className="w-full h-full relative z-10"
      />
    </div>
  );
};
