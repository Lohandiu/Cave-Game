const { contextBridge } = require('electron');
const os = require('os');

// Безопасный мост между Node.js и браузером
contextBridge.exposeInMainWorld('electronAPI', {
  getLocalIP: () => {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        // Ищем IPv4 адрес, который не является внутренним (127.0.0.1)
        if (net.family === 'IPv4' && !net.internal) {
          return net.address;
        }
      }
    }
    return '127.0.0.1'; // Если не нашли, возвращаем localhost
  }
});

window.addEventListener('DOMContentLoaded', () => {
  console.log('Глубина: preload OK');
});