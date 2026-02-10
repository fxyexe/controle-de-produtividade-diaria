import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MarioGame({ onClose }) {
    const canvasRef = useRef(null);
    const [score, setScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = 800;
        canvas.height = 400;

        // Load player image
        const playerImg = new Image();
        playerImg.src = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/bb867e252_image.png';

        // Load background image
        const bgImg = new Image();
        bgImg.src = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/4812fcb0e_image.png';

        // Game state
        let player = {
            x: 50,
            y: 250,
            width: 40,
            height: 40,
            velocityY: 0,
            jumping: false,
            color: '#e74c3c'
        };

        let obstacles = [];
        let gameSpeed = 3;
        let currentScore = 0;
        let animationId;
        let isGameOver = false;

        // Controls
        const keys = {};
        const handleKeyDown = (e) => {
            keys[e.code] = true;
            if (e.code === 'Space' && !player.jumping) {
                player.velocityY = -12;
                player.jumping = true;
            }
        };
        const handleKeyUp = (e) => keys[e.code] = false;

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        // Generate obstacles
        function createObstacle() {
            const height = Math.random() * 60 + 30;
            obstacles.push({
                x: canvas.width,
                y: canvas.height - height - 50,
                width: 40,
                height: height,
                color: '#e74c3c',
                texto: 'AUMENTO'
            });
        }

        // Game loop
        function gameLoop() {
            if (isGameOver) return;

            // Clear canvas with background image
            if (bgImg.complete) {
                ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
            } else {
                ctx.fillStyle = '#87ceeb';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            // Draw ground
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(0, canvas.height - 50, canvas.width, 50);

            // Update player
            player.velocityY += 0.6; // Gravity
            player.y += player.velocityY;

            // Ground collision
            if (player.y + player.height >= canvas.height - 50) {
                player.y = canvas.height - 50 - player.height;
                player.velocityY = 0;
                player.jumping = false;
            }

            // Draw player (with image if loaded)
            if (playerImg.complete) {
                ctx.drawImage(playerImg, player.x, player.y, player.width, player.height);
            } else {
                ctx.fillStyle = player.color;
                ctx.fillRect(player.x, player.y, player.width, player.height);
            }

            // Draw and update obstacles
            obstacles = obstacles.filter(obs => {
                obs.x -= gameSpeed;

                // Draw obstacle
                ctx.fillStyle = obs.color;
                ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
                
                // Draw text
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 10px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(obs.texto, obs.x + obs.width / 2, obs.y + obs.height / 2 + 3);

                // Collision detection
                if (
                    player.x < obs.x + obs.width &&
                    player.x + player.width > obs.x &&
                    player.y < obs.y + obs.height &&
                    player.y + player.height > obs.y
                ) {
                    isGameOver = true;
                    setGameOver(true);
                    return false;
                }

                // Score point
                if (obs.x + obs.width < player.x && !obs.scored) {
                    obs.scored = true;
                    currentScore++;
                    setScore(currentScore);
                }

                return obs.x + obs.width > 0;
            });

            // Add new obstacles
            if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < canvas.width - 300) {
                createObstacle();
            }

            // Draw score
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px Arial';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3;
            ctx.strokeText(`Aumentos dados: ${currentScore}`, 10, 30);
            ctx.fillText(`Aumentos dados: ${currentScore}`, 10, 30);

            animationId = requestAnimationFrame(gameLoop);
        }

        gameLoop();

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            cancelAnimationFrame(animationId);
        };
    }, []);

    const restart = () => {
        setScore(0);
        setGameOver(false);
        // Force re-render to restart game
        window.location.reload();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-white rounded-lg p-6 shadow-2xl relative">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    className="absolute top-2 right-2"
                >
                    <X className="w-5 h-5" />
                </Button>
                
                <div className="text-center mb-4">
                    <h2 className="text-2xl font-bold text-slate-800">🎮 No increase in exports</h2>
                    <p className="text-sm text-slate-600">Pressione ESPAÇO para pular</p>
                </div>

                <canvas 
                    ref={canvasRef} 
                    className="border-4 border-slate-800 rounded"
                />

                {gameOver && (
                    <div className="mt-4 text-center">
                        <p className="text-xl font-bold text-red-600 mb-2">Game Over!</p>
                        <p className="text-lg mb-3">Aumentos dados: {score}</p>
                        <Button onClick={onClose}>
                            Fechar
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}