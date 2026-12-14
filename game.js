"use strict"

const canvas = document.getElementById('canvas');
const _context = canvas.getContext('2d');

const canvas_width = 1024;
const canvas_height = 600;
const ballImage = new Image(70, 70);
ballImage.src = './source/basketball.png';
const bgImage = new Image(1024, 600);
bgImage.src = './source/nightcity.jpg';

var basketball = {
    width: 65,
    height: 65,
    image: ballImage,
    positionX: 800,
    positionY: 100,
    velocityX: 0,
    velocityY: 0
};

function animate() {
    requestAnimationFrame(animate);
    basketball.positionY += basketball.velocityY;
    if (basketball.positionY + basketball.height + basketball.velocityY >= canvas_height ) {
        basketball.velocityY *= -0.75;
    } else basketball.velocityY += 0.7;
    
    _context.drawImage(bgImage, 0, 0, canvas_width, canvas_height);
    _context.drawImage(
        basketball.image, 
        basketball.positionX, 
        basketball.positionY, 
        basketball.width,
        basketball.height
    );

}

canvas.addEventListener('click', function(e) {
    var offsetX = e.offsetX;
    var offsetY = e.offsetY;

    console.log(offsetY)
    console.log(basketball.positionY)
});

animate();