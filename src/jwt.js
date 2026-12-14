import { createHmac, timingSafeEqual } from 'node:crypto';

const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

function sign(data, secret)
{
  return createHmac('sha256', secret).update(data).digest('base64url');
}

export function signToken(payload, secret)
{
  const header = { alg: 'HS256', typ: 'JWT' };
  const data = `${encode(header)}.${encode(payload)}`;
  return `${data}.${sign(data, secret)}`;
}

export function verifyToken(token, secret, nowInSec)
{
  if (typeof token !== 'string')
  {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3)
  {
    return null;
  }

  const [header, payload, signature] = parts;

  const expectedSignature = Buffer.from(sign(`${header}.${payload}`, secret));
  const givenSignature = Buffer.from(signature);

  if (expectedSignature.length !== givenSignature.length || !timingSafeEqual(expectedSignature, givenSignature))
  {
    return null;
  }

  try
  {
    const headerStr = JSON.parse(Buffer.from(header, 'base64url').toString());
    const payloadStr = JSON.parse(Buffer.from(payload, 'base64url').toString());

    if (headerStr.alg !== 'HS256')
    {
      return null;
    }

    if (typeof payloadStr.exp !== 'number' || payloadStr.exp <= nowInSec)
    {
      return null;
    }

    return payloadStr;
  }
  catch
  {
    return null;
  }
}