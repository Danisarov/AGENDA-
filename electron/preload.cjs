'use strict';

// Preload mínimo y seguro: no expone APIs de Node.js a la aplicación web.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('velaDesktop', {
  isDesktop: true,
  platform: process.platform,
});
