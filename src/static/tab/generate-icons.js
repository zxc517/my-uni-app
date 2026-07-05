const fs = require('fs');
const path = require('path');

const createIcon = (color) => {
  const size = 48;
  const center = size / 2;
  const radius = 14;
  const thickness = 2;
  
  let png = Buffer.alloc(0);
  
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  png = Buffer.concat([png, signature]);
  
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  
  const ihdrChunk = createChunk('IHDR', ihdr);
  png = Buffer.concat([png, ihdrChunk]);
  
  const rawData = [];
  for (let y = 0; y < size; y++) {
    rawData.push(0);
    for (let x = 0; x < size; x++) {
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      const isInCircle = dist <= radius && dist >= radius - thickness;
      
      if (isInCircle) {
        rawData.push(color.r, color.g, color.b, color.a);
      } else {
        rawData.push(0, 0, 0, 0);
      }
    }
  }
  
  const rawBuffer = Buffer.from(rawData);
  const { deflateSync } = require('zlib');
  const compressed = deflateSync(rawBuffer);
  
  const idatChunk = createChunk('IDAT', compressed);
  png = Buffer.concat([png, idatChunk]);
  
  const iendChunk = createChunk('IEND', Buffer.alloc(0));
  png = Buffer.concat([png, iendChunk]);
  
  return png;
};

const createChunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  
  const typeBuffer = Buffer.from(type);
  const crcData = Buffer.concat([typeBuffer, data]);
  const crc = crc32(crcData);
  
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc >>> 0, 0);
  
  return Buffer.concat([length, typeBuffer, data, crcBuffer]);
};

const crc32 = (buf) => {
  let crc = 0xFFFFFFFF;
  const table = [];
  
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  
  return crc ^ 0xFFFFFFFF;
};

const icons = {
  'recipe': { r: 153, g: 153, b: 153, a: 255 },
  'recipe-active': { r: 102, g: 126, b: 234, a: 255 },
  'menu': { r: 153, g: 153, b: 153, a: 255 },
  'menu-active': { r: 102, g: 126, b: 234, a: 255 },
  'profile': { r: 153, g: 153, b: 153, a: 255 },
  'profile-active': { r: 102, g: 126, b: 234, a: 255 }
};

const outputDir = __dirname;

Object.entries(icons).forEach(([name, color]) => {
  const png = createIcon(color);
  const filePath = path.join(outputDir, `${name}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`Created: ${filePath}`);
});

console.log('All icons generated!');
