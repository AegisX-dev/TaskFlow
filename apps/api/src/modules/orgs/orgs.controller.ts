import { FastifyReply, FastifyRequest } from 'fastify';
import { orgsService } from './orgs.service.js';
import { addOrgMemberSchema, JwtPayload } from '@taskflow/shared';

export class OrgsController {
  async getOrganization(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const org = await orgsService.getOrganization(user.orgId);
    return reply.status(200).send(org);
  }

  async listMembers(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const members = await orgsService.listMembers(user.orgId);
    return reply.status(200).send({ data: members });
  }

  async addMember(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user as JwtPayload;
    const validatedInput = addOrgMemberSchema.parse(request.body);
    const member = await orgsService.addMember(
      user.orgId,
      validatedInput.email,
      validatedInput.role
    );
    return reply.status(201).send(member);
  }
}

export const orgsController = new OrgsController();
