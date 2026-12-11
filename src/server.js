require('dotenv').config();
const { getJwtSecret } = require('./config/jwtSecret');

getJwtSecret();

const app = require('./app');

const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
