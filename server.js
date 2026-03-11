const { createApp } = require('./src/app');

const { app, port } = createApp();

app.listen(port, () => {
  console.log(`File Locker Memo listening on http://localhost:${port}`);
});
