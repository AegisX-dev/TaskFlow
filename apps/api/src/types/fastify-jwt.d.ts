import '@fastify/jwt';
import { JwtPayload } from '@taskflow/shared';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload;
    user: JwtPayload;
  }
}
