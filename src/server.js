import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath, URLSearchParams } from 'node:url';
import { signToken, verifyToken } from './jwt.js';

const DIRNAME = path.dirname(fileURLToPath(import.meta.url));
const DEF_TOKEN_LIFETIME = 900;

export function buildApp(config)
{
    const app = Fastify();

    app.register(fastifyStatic,
        {
            root: path.join(DIRNAME, '..', 'public')
        }
    );

    app.post('/auth', async (req, reply) =>
    {
        const { login, password } = req.body ?? {};

        if (login !== config.login || password !== config.password)
        {
            return reply.code(401).send({ error: 'Invalid credentials.' });
        }
        
        const iat = Math.floor(Date.now() / 1000);
        const lifetime = config.tokenLifetime ?? DEF_TOKEN_LIFETIME;
        
        const token = signToken({ login, iat, exp: iat + lifetime }, config.jwtSecret);

        return { token };
    });

    app.register(async (api) =>
    {
        api.addHook('onRequest', async (req, reply) =>
        {
            const header = req.headers.authorization ?? '';

            const [scheme, token] = header.split(' ');

            const payload = (scheme === 'Bearer') ? verifyToken(token, config.jwtSecret, Math.floor(Date.now() / 1000)) : null;

            if (!payload)
            {
                return reply.code(401).send({ error: 'Unauthorized.' });
            }

            req.user = payload;
        });

        api.get('/products', async (req, reply) =>
        {
            const params = new URLSearchParams(req.query).toString();

            try
            {
                const res = await fetch(`${config.externalApiUrl}/products?${params}`);

                if (!res.ok)
                {
                    return reply.code(502).send({ error: 'External API error.' });
                }

                return await res.json();
            }
            catch
            {
                return reply.code(502).send({ error: 'External API unavailable.' });
            }
        });
    }, { prefix: '/api' });

    return app;
}