import { buildApp } from './server.js';
 
const {
  PORT,
  HOST,
  AUTH_LOGIN,
  AUTH_PASSWORD,
  JWT_SECRET,
  JWT_EXPIRES_IN_SECONDS,
  EXTERNAL_API_URL,
} = process.env;

if (!AUTH_LOGIN || !AUTH_PASSWORD || !JWT_SECRET || !EXTERNAL_API_URL)
{
    console.error('Missing .env variables, check .env.example');
    process.exit(1);
}

const app = buildApp(
    {
        login: AUTH_LOGIN,
        password: AUTH_PASSWORD,
        jwtSecret: JWT_SECRET,
        tokenLifetime: Number(JWT_EXPIRES_IN_SECONDS) || 900,
        externalApiUrl: EXTERNAL_API_URL,
    }
);

try
{
    const address = await app.listen(
        {
            port: Number(PORT) || 3000,
            host: HOST || '127.0.0.1',
        }
    );

    console.log(`Server's listening to ${address}`);
}
catch (error)
{
    console.error(error);
    process.exit(1);
}