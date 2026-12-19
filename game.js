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

const spriteImage = new Image(350, 350);
spriteImage.src = './source/nakroth.png';

var sprite = {
    x: 80,
    y: 360,
    width: 350,
    height: 350,
    image: spriteImage
};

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

const hoopNet = {
    x: target.x,
    y: target.y,
    width: target.width,
    height: 100,
    rows: 6,
    cols: 8,
    stiffness: 0.08,
    damping: 0.90,
    nodes: []
};

const mouse = {
    x: 0,
    y: 0,
    active: false
};

const spawnPosition = {
    x: 290,
    y: 450
};

let shotState = 'ready';
let shotStartedAt = 0;
let resultAt = 0;
let isShoot = false;

const resultDelay = 550;
const maxShotDuration = 6000;

const flightTime = 40;

const gravity = 0.7;
const bounce = 0.75;
var score = 0;

function setHoopPosition(x, y) {
    target.x = x;
    target.y = y;

    // Rim 1
    hoopRim.rim1.x = x - 5;
    hoopRim.rim1.y = y - 3;

    // Rim 2
    hoopRim.rim2.x = x + target.width + 5;
    hoopRim.rim2.y = y - 3;

    // Rim Edge
    hoopRim.rimEdge.x = x - 10;
    hoopRim.rimEdge.y = y - 8;

    // Hoop Net
    hoopNet.x = x;
    hoopNet.y = y;

    initialHoopNet();
};

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

function randomizeHoopPosition() {
    const minX = spawnPosition.x + basketball.width + 80;
    const maxX = canvas_width - target.width - 30;

    const minY = 140;
    const maxY = Math.min(spawnPosition.y - 80, canvas_height - hoopNet.height - 40);

    // Valiadate Boundary
    if (minX > maxX || minY > maxY) {
        console.warn('Invalid hoop position range');
        return;
    };
    let x, y;

    for (let attempt = 0; attempt < 30; attempt++) {
        x = randomInt(minX, maxX);
        y = randomInt(minY, maxY);

        const distance = Math.hypot(x - target.x, y - target.y);
        if (distance >= 150) break;
    }

    setHoopPosition(x, y);
};

function resetRound() {
    basketball.positionX = spawnPosition.x;
    basketball.positionY = spawnPosition.y;

    basketball.previousX = spawnPosition.x;
    basketball.previousY = spawnPosition.y;

    basketball.velocityX = 0;
    basketball.velocityY = 0;

    basketball.rotation = 0;
    basketball.angularVelocity = 0;

    randomizeHoopPosition();

    shotState = 'ready';
    shotStartedAt = 0;
    resultAt = 0;
    isShoot = false;
};

function drawHoopRim() {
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

function initialHoopNet() {
    hoopNet.nodes = [];

    for (let row = 0; row < hoopNet.rows; row++) { // LOOP BY ROWS IN HOOP NET.
        const progress = row / (hoopNet.rows - 1);

        const rowWidth = hoopNet.width * ( 1 - progress * 0.35);
        const startX = hoopNet.x + (hoopNet.width - rowWidth) / 2;

        const nodes = [];
        
        for (let col = 0; col < hoopNet.cols; col++) {
            const x = startX + rowWidth * col / (hoopNet.cols - 1);
            const y = hoopNet.y + hoopNet.height * progress;

            nodes.push({
                x: x,
                y: y,
                originX: x,
                originY: y,
                velocityX: 0,
                velocityY: 0,
                fixed: row === 0
            });
        }
        hoopNet.nodes.push(nodes);
    }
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
            return true;
        }
    }

    return false;
}

function finishShot(result, now) {
    if (shotState !== 'shooting') return;

    shotState = result;
    resultAt = now;

    if (result === 'goal') {
        score += 300;
        console.log('Goal', score);
    } else {
        console.log('Miss!')
    }
};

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

function calculateVelocity(targetX, targetY) {
    const centerX = basketball.positionX + basketball.width / 2;
    const centerY = basketball.positionY + basketball.height / 2;

    const dx = targetX - centerX;
    const dy = targetY - centerY;

    return {
        x: dx / flightTime,
        y: (dy - 0.5 * gravity * flightTime ** 2) / flightTime
    };
}

function drawGuideLine() {
  if (!mouse.active || shotState !== 'ready') return;

  const radius = basketball.width / 2;

  const centerX = basketball.positionX + radius;
  const centerY = basketball.positionY + radius;

  const velocity = calculateVelocity(mouse.x, mouse.y);

  _context.save();

  for (let t = 1; t <= flightTime; t++) {
    const x = centerX + velocity.x * t;
    const y = centerY + velocity.y * t + 0.5 * gravity * t ** 2;

    // Floor & Wall Collision
    if (
      y + radius >= canvas_height ||
      x - radius <= 0 ||
      x + radius >= canvas_width
    ) {
      break;
    }

    // Hoop Rim Collision
    const hitRim = [hoopRim.rim1, hoopRim.rim2].some((rim) => {
      const distance = Math.hypot(x - rim.x, y - rim.y);

      return distance <= radius + rim.radius;
    });

    if (hitRim) break;

    // Draw every 4 frames
    if (t % 4 !== 0) continue;

    // Fade Effect
    _context.globalAlpha = 1 - (t / flightTime) * 0.8;

    _context.beginPath();
    _context.fillStyle = 'white';
    _context.arc(x, y, 3, 0, Math.PI * 2);
    _context.fill();
  }

  _context.restore();
}

function drawHoopNet() {
    _context.save();

    _context.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    _context.lineWidth = 1.5;

    _context.beginPath();

    for (let row = 0; row < hoopNet.rows - 1; row++) {
        for (let col = 0; col < hoopNet.cols; col++) {

            const node = hoopNet.nodes[row][col];

            // Vertical line
            const bottom = hoopNet.nodes[row + 1][col];

            _context.moveTo(node.x, node.y);
            _context.lineTo(bottom.x, bottom.y);

            // Diagonal line
            if (col < hoopNet.cols - 1) {
                const right = hoopNet.nodes[row + 1][col + 1];

                _context.moveTo(node.x, node.y);
                _context.lineTo(right.x, right.y);
            }

            if (col > 0) {
                const left = hoopNet.nodes[row + 1][col - 1];

                _context.moveTo(node.x, node.y);
                _context.lineTo(left.x, left.y);
            }
        }
    }

    _context.stroke();
    _context.restore();
}

function drawSprite() {
    _context.save();
    _context.drawImage(sprite.image, sprite.x, sprite.y, sprite.width, sprite.height,);
    _context.restore();
}

function updateHoopNet() {
    hoopNet.nodes.forEach(row => {
        row.forEach(node => {
            if (node.fixed) return;

            // Spring Force
            const forceX = (node.originX - node.x) * hoopNet.stiffness;
            const forceY = (node.originY - node.y) * hoopNet.stiffness;

            // Apply Force
            node.velocityX += forceX;
            node.velocityY += forceY;

            // Damping
            node.velocityX *= hoopNet.damping;
            node.velocityY *= hoopNet.damping;

            // Update Position
            node.x += node.velocityX;
            node.y += node.velocityY;
        });
    });
}

function checkNetCollision() {
    const radius = basketball.width / 2;

    const centerX = basketball.positionX + radius;
    const centerY = basketball.positionY + radius;

    hoopNet.nodes.forEach(row => {
        row.forEach(node => {
            if (node.fixed) return;

            const dx = node.x - centerX;
            const dy = node.y - centerY;

            const distance = Math.hypot(dx, dy);

            if (distance < radius) {

                // Collision Normal
                const nx = distance === 0 ? 1 : dx / distance;
                const ny = distance === 0 ? 0 : dy / distance;

                const overlap = radius - distance;

                // Push node outside basketball
                node.x += nx * overlap;
                node.y += ny * overlap;

                // Transfer ball movement to net
                node.velocityX += basketball.velocityX * 0.15;
                node.velocityY += basketball.velocityY * 0.15;
            }
        });
    });
}

function drawBasketball() {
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
}

function applyPhysic(now) {
    basketball.previousX = basketball.positionX;
    basketball.previousY = basketball.positionY;

    // Porjectile Motion
    basketball.positionX += basketball.velocityX;
    basketball.positionY += basketball.velocityY + 0.5 * gravity;

    // Gravity
    basketball.velocityY += gravity;

    // Ball Rotation Motion
    basketball.rotation += basketball.angularVelocity;
    basketball.angularVelocity *= 0.998;

    const hitFloor = basketball.positionY + basketball.height >= canvas_height;

    if (hitFloor) {
        // Floor Collision
        if (basketball.positionY + basketball.height >= canvas_height) {
            basketball.positionY = canvas_height - basketball.height;
            basketball.velocityY *= -bounce;

            // Friction
            basketball.velocityX *= 0.95;

            // Ball Rotation
            basketball.angularVelocity = (basketball.velocityX / (basketball.width / 2)) * 1.5;
        }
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
    if (shotState === 'shooting') {
        if (checkGoal()) {
            finishShot('goal', now);
        } else if (
            hitFloor ||
            now - shotStartedAt >= maxShotDuration
        ) {
            finishShot('miss', now);
        }
    }

    // Draw Target
    _context.fillStyle = target.color;
    _context.fillRect(target.x, target.y, target.width, target.height);
    
    // Net Physics
    updateHoopNet();

    if (shotState !== "ready") {
      checkNetCollision();
    }

    // Start next round
    if (
      (shotState === "goal" || shotState === "miss") &&
      now - resultAt >= resultDelay
    ) {
      resetRound();
    }
}

function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    if (isShoot) applyPhysic(now);

    // Render Background
    _context.drawImage(bgImage, 0, 0, canvas_width, canvas_height);
    _context.save();
    
    // Render Sprite
    drawSprite();

    // Render Basketball
    drawBasketball();
    drawHoopRim();
    
    // Render Hoop Net
    drawHoopNet();
    drawGuideLine();
    drawScore();
}

canvas.addEventListener('mousemove', (e) => {
    mouse.x = e.offsetX;
    mouse.y = e.offsetY;
    mouse.active = true;
});

canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
});

canvas.addEventListener('click', function(e) {
    if (shotState !== 'ready') return;
    isShoot = true;
    const velocity = calculateVelocity(e.offsetX, e.offsetY);

    shotState = 'shooting';
    shotStartedAt = performance.now();

    // Shoot trigger
    basketball.velocityX = velocity.x;
    basketball.velocityY = velocity.y;

    // Rotation
    basketball.angularVelocity = basketball.velocityX / (basketball.width / 2) * 1.5;
});

resetRound();
animate();