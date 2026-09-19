const { app, BrowserWindow } = require('electron')
app.whenReady().then(async () => {
  let printWindow = new BrowserWindow({ show: true })
  
  // Test raw HTML with # and ? (like NativePHP does)
  const rawHtml = "<html><body><h1>Hello #World?</h1></body></html>"
  await printWindow.loadURL(`data:text/html;charset=UTF-8,${rawHtml}`)
  
  setTimeout(async () => {
    let printWindow2 = new BrowserWindow({ show: true })
    const encodedHtml = encodeURIComponent(rawHtml)
    await printWindow2.loadURL(`data:text/html;charset=UTF-8,${encodedHtml}`)
  }, 2000)
})
