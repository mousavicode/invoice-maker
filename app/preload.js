"use strict";
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  printInvoice: data => ipcRenderer.invoke("print-invoice", data),
  printInvoiceDialog: data => ipcRenderer.invoke("print-invoice-dialog", data),
  savePdf: data => ipcRenderer.invoke("save-pdf", data),
  chooseLogo: () => ipcRenderer.invoke("choose-logo")
});
