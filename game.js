"use strict"

const canvas = document.getElementById('canvas');
const _context = canvas.getContext('2d');

const canvas_width = 1280;
const canvas_height = 720;
const ballImage = new Image(55, 55);
ballImage.src = './source/basketball.png';
const bgImage = new Image(canvas_width, canvas_height);
bgImage.src = './source/nightcity.jpg';
const netHoopImage = new Image(100, 100);
netHoopImage.src = './source/hoop-net.png';

var basketball = {
    width: 50,
    height: 50,
    image: ballImage,
    positionX: 110,
    positionY: 80,
    velocityX: 0,
    velocityY: 0,
    // Rotation
    rotation: 0,
    angularVelocity: 0,
    // Goal Detection
    previousX: 800,
    previousY: 100
};

var target = {
    width: 100,
    height: 1,
    color: 'green',
    x: 1150,
    y: 308
};

var hoopRim = {
    rim1: {
        x: target.x - 5,
        y: target.y - 3,
        radius: 5
    },
    rim2: {
        x: target.x + 105,
        y: target.y - 3,
        radius: 5
    },
    rimEdge: {
        x: target.x - 10,
        y: target.y - 8,
        width: target.width + 20,
        height: 10
    }
}

const gravity = 0.7;
const bounce = 0.75;
var score = 0;

function drawHoopRim() {
    _context.drawImage(
        netHoopImage, 
        1140,
        300,
        120,
        100
    );
    _context.fillStyle = "red";
    // Draw Hoop Rim
    _context.fillRect(
        hoopRim.rimEdge.x, 
        hoopRim.rimEdge.y, 
        hoopRim.rimEdge.width, 
        hoopRim.rimEdge.height
    );
    // Draw Hoop Rim1 & Rim2
    [hoopRim.rim1, hoopRim.rim2].forEach(rim => {
        _context.beginPath();
        _context.arc(
            rim.x,
            rim.y,
            rim.radius,
            0,
            Math.PI * 2
        );
        _context.fillStyle = 'red';
        _context.fill();
    });
}

function drawTarget() {
    _context.fillStyle = target.color;
    _context.fillRect(
        target.x,
        target.y,
        target.width,
        target.height
    );
}

function checkGoal() {
    const radius = basketball.width / 2;
    const centerX = basketball.positionX + radius;
    const centerY = basketball.positionY + radius;
    const previousCenterX = basketball.previousX + radius;
    const previousCenterY = basketball.previousY + radius;
    // Check the ball move past the target from above to under to rim
    if (
        previousCenterY < target.y &&
        centerY >= target.y &&
        basketball.velocityY > 0
    ) {
        const t = (target.y - previousCenterY) / (centerY - previousCenterY);
        const crossingX = previousCenterX + (centerX - previousCenterX) * t;
        if (crossingX >= target.x && crossingX <= target.x + target.width) {
            score += 300;
            console.log('Goal!', score);
        }
    }
}

function checkRimCollision(rim) {
    const ballRadius = basketball.width / 2;
    const centerX = basketball.positionX + ballRadius;
    const centerY = basketball.positionY + ballRadius;
    const dx = centerX - rim.x;
    const dy = centerY - rim.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = ballRadius + rim.radius;
    if (distance < minDistance) {
        // Collision Normal
        const nx = distance === 0 ? 0 : dx / distance;
        const ny = distance === 0 ? 0 : dy / distance;
        // Prevent Ball Overlap
        const overlap = minDistance - distance;
        basketball.positionX += nx * overlap;
        basketball.positionY += ny * overlap;
        // Calculate Speed Collision Direction
        const dot = basketball.velocityX * nx + basketball.velocityY * ny;
        const restitution = 0.75;
        // Bounce when ball move to the rim
        if (dot < 0) {
            basketball.velocityX -= (1 + restitution) * dot * nx;
            basketball.velocityY -= (1 + restitution) * dot * ny;
        }
    }
}

function drawScore() {
    _context.font = "bold 32px Arial";
    _context.fillStyle = "white";
    _context.textAlign = "left";
    _context.fillText(`Score: ${score}`, 30, 50);
}

function animate() {
    requestAnimationFrame(animate);
    // Porjectile Motion
    basketball.positionX += basketball.velocityX;
    basketball.positionY += basketball.velocityY + 0.5 * gravity;
    // Gravity
    basketball.velocityY += gravity;
    // Ball Rotation Motion
    basketball.rotation += basketball.angularVelocity;
    basketball.angularVelocity *= 0.998;

    // Floor Collision
    if (basketball.positionY + basketball.height >= canvas_height ) {
        basketball.positionY = canvas_height - basketball.height;
        basketball.velocityY *= -bounce;
        // Friction
        basketball.velocityX *= 0.95;
        // Ball Rotation
        basketball.angularVelocity = (basketball.velocityX / (basketball.width / 2)) * 1.5;
    }
    // Right Wall Collision
    if (basketball.positionX + basketball.width >= canvas_width ) {
        basketball.positionX = canvas_width - basketball.width;
        basketball.velocityX *= -bounce;
    }
    // Left Wall Collision
    if (basketball.positionX <= 0 ) {
        basketball.positionX = 0;
        basketball.velocityX *= -bounce;
    }
    // Hoop Collision
    checkRimCollision(hoopRim.rim1);
    checkRimCollision(hoopRim.rim2);
    // Goal Detection
    checkGoal();
    // Draw Background
    _context.drawImage(bgImage, 0, 0, canvas_width, canvas_height);
    _context.save();
    // Change the pivot to the center of basketball
    _context.translate(
        basketball.positionX + basketball.width / 2,
        basketball.positionY + basketball.height / 2
    );
    _context.rotate(basketball.rotation);
    // Draw Basketball at the center of pivot.
    _context.drawImage(
        basketball.image, 
        -basketball.width / 2, 
        -basketball.height / 2, 
        basketball.width,
        basketball.height
    );
    _context.restore();
    // Draw Target
    _context.fillStyle = target.color;
    _context.fillRect(target.x, target.y, target.width, target.height);
    drawHoopRim();
    drawScore();
}

canvas.addEventListener('click', function(e) {
    const centerX = basketball.positionX + basketball.width / 2;
    const centerY = basketball.positionY + basketball.height / 2;
    const dx = e.offsetX - centerX;
    const dy = e.offsetY - centerY;
    const time = 40;
    // Shoot trigger
    basketball.velocityX = dx / time;
    basketball.velocityY = (dy - 0.5 * gravity * time ** 2) / time;
    // Rotation
    basketball.angularVelocity = basketball.velocityX / (basketball.width / 2);
});

animate();